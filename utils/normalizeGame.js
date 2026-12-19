// Dựng lại các bước xem lại ván (replay) từ poker_log.data mà server lưu khi ván kết thúc.
//
// Dòng đời 1 ván: pre-flop → flop → turn → river → showdown. Mỗi step có field `round`
// cho biết nó thuộc vòng nào. Vòng nào không có trong log (flop/turn/river) thì replay
// dừng ở vòng cuối có thật, không bịa thêm vòng.
//
// Quy tắc kết thúc 1 vòng cược:
// - mọi người chưa fold và còn chip đều đã action trong vòng đó, VÀ
// - mức cược trên bàn của họ bằng nhau (= currentBet). Người lệch phải là người đã all-in.
// - bet/raise/all-in nâng mức cược thì những người đã action trước đó phải action lại.
// - pre-flop: SB/BB có cược blind nhưng chưa tính là đã action (BB vẫn được check/raise).
// Fold hết còn 1 người → ván kết thúc ngay. Còn ≤1 người có thể action (còn lại all-in)
// → lật các lá còn lại liên tiếp rồi showdown.
//
// Đặc điểm log của server (đúng chủ ý, replay phải chịu được):
// - call: amount = tổng cược sau khi call, hoặc 0 nếu call khép vòng → không dùng amount.
// - bet/raise: amount = tổng mức cược.
// - all-in: người chơi đẩy hết chip còn lại → không dùng amount.

const ROUNDS = ['pre-flop', 'flop', 'turn', 'river', 'showdown']

const ROUND_LABELS = {
  'pre-flop': 'Pre-flop',
  flop: 'Flop',
  turn: 'Turn',
  river: 'River',
  showdown: 'Showdown',
}

const clone = (value) => value === undefined ? undefined : JSON.parse(JSON.stringify(value))

const emptyPosition = () => ({
  user: undefined, chips: 0, betBalance: 0, isFold: false,
  namePos: '', cards: [], isPlaying: false, winBalance: 0,
  action: '', resultCard: null, isAllIn: false,
})

const normalizeData = (payload) => {
  const result = payload?.data || payload || {}
  if (!result?.table) return { steps: [], setting: { smallBlind: 1 }, dealer: undefined, players: [] }

  const actions = result.table.actions || []
  const setting = result.setting || { smallBlind: 1 }

  const players = (result.players || []).map((p) => ({
    userName: p.userName,
    startBalance: p.startBalance ?? p.accBalance ?? 0,
    finalBalance: p.accBalance ?? 0,
  }))

  // ----- trạng thái bàn -----
  const posState = {}
  for (let i = 1; i <= 9; i++) {
    const src = result.position?.[i]
    posState[i] = src?.user
      ? {
        ...emptyPosition(),
        user: { userName: src.user.userName },
        chips: src.user.startBalance ?? src.user.accBalance ?? 0,
        namePos: src.namePos || '',
        cards: clone(src.cards || []),
        isPlaying: src.isPlaying || false,
      }
      : emptyPosition()
  }
  // Người rời bàn giữa ván (đã fold rồi mới rời) không còn ghế trong log nhưng vẫn có
  // action. Giữ họ như "ghế ẩn" (không hiển thị) để tính đúng pot và lượt action.
  const GHOST_CHIPS = Number.MAX_SAFE_INTEGER
  // (kể cả người rời rồi ngồi lại ghế khác: ghế mới có isPlaying = false)
  const seatedNames = new Set(Object.values(posState).filter((p) => p.isPlaying).map((p) => p.user?.userName).filter(Boolean))
  const ghostNames = [...new Set(actions.map((a) => a.user).filter((u) => u && !seatedNames.has(u)))]
  ghostNames.forEach((userName, idx) => {
    posState[`ghost${idx + 1}`] = {
      ...emptyPosition(), user: { userName }, chips: GHOST_CHIPS, isPlaying: true, isGhost: true,
    }
  })

  const seats = Object.keys(posState)
  const inHand = () => seats.filter((p) => posState[p].user && posState[p].isPlaying)
  const nonFolded = () => inHand().filter((p) => !posState[p].isFold)
  const canAct = () => nonFolded().filter((p) => posState[p].chips > 0 && !posState[p].isAllIn)

  // Các lá chung có trong log, theo thứ tự vòng.
  const boardFromLog = {
    flop: result.table.flop || null,
    turn: result.table.turn || null,
    river: result.table.river || null,
  }
  const board = { flop: null, turn: null, river: null }

  let pot = 0
  let currentBet = 0
  let round = 'pre-flop'
  let acted = new Set()
  let handOver = false
  // Những chỗ log lệch với quy tắc chia vòng (để debug/kiểm tra dữ liệu).
  const warnings = []

  // ----- blind -----
  // Server: SB = ghế chơi kế D, BB = ghế chơi kế SB (bàn 2 người thì D là BB). Nhưng người
  // rời bàn giữa ván làm ghế trong log trống / isPlaying = false, và log cũ có ván tên vị
  // trí bị tính lại giữa ván. Nên xác định blind theo thứ tự ưu tiên:
  //   1. bằng chứng trong action: action đầu tiên của mỗi người luôn ở pre-flop; fold có
  //      amount > 0 → amount là blind họ đã đặt; check → họ là BB;
  //   2. namePos SB/BB, nếu ghế đó có chơi ván này (ghế trống → người đã rời = ghế ẩn);
  //   3. tính từ ghế D như server.
  const dealerPosition = seats.find((p) => posState[p].namePos === 'D')
  const smallBlind = Number(setting.smallBlind || 0)
  const actedNames = new Set(actions.map((a) => a.user))
  const ghostOf = (userName) => seats.find((p) => posState[p].isGhost && posState[p].user.userName === userName)
  // ghế còn trong log nhưng isPlaying = false mà có action → người đó rời rồi ngồi lại
  const wasPlaying = (seat) => !!posState[seat]?.isPlaying
    || (!!posState[seat]?.user && actedNames.has(posState[seat].user.userName) && !!ghostOf(posState[seat].user.userName))
  const blindTarget = (seat) => (posState[seat]?.isPlaying ? seat : ghostOf(posState[seat]?.user?.userName))
  const nextPlaying = (from) => {
    let p = +from
    for (let g = 0; g < 9; g++) { p = p >= 9 ? 1 : p + 1; if (wasPlaying(p)) break }
    return p
  }

  const blindsFromEvidence = () => {
    const seen = new Set()
    let sb
    let bb
    actions.forEach((a) => {
      if (seen.has(a.user)) return
      seen.add(a.user)
      const p = inHand().find((q) => posState[q].user.userName === a.user)
      const amount = Number(a.amount || 0)
      if (!p) return
      if (a.action === 'fold' && amount > 0 && amount === smallBlind) sb = sb || p
      if ((a.action === 'fold' && amount > 0 && amount === smallBlind * 2) || a.action === 'check') bb = bb || p
    })
    return [sb, bb]
  }

  const blindsFromNames = () => {
    const namedSb = seats.find((p) => posState[p].namePos === 'SB')
    const namedBb = seats.find((p) => posState[p].namePos === 'BB')
    if (!namedSb && !namedBb) return [undefined, undefined]
    // người rời hẳn (không còn ghế nào trong log) giữ blind bị thiếu tên
    const ghostsWithoutSeat = seats.filter((p) => posState[p].isGhost
      && !Object.values(posState).some((q) => !q.isGhost && q.user?.userName === posState[p].user.userName))
    const sb = namedSb ? (wasPlaying(namedSb) ? blindTarget(namedSb) : undefined) : ghostsWithoutSeat.shift()
    const bb = namedBb ? (wasPlaying(namedBb) ? blindTarget(namedBb) : undefined)
      : (inHand().length === 2 && dealerPosition ? blindTarget(dealerPosition) : ghostsWithoutSeat.shift())
    return sb && bb ? [sb, bb] : [undefined, undefined]
  }

  const blindsFromDealer = () => {
    if (!dealerPosition) return [undefined, undefined]
    const sbSeat = nextPlaying(dealerPosition)
    return [blindTarget(sbSeat), blindTarget(nextPlaying(sbSeat))]
  }

  const [sbEvidence, bbEvidence] = blindsFromEvidence()
  const [sbFallback, bbFallback] = blindsFromNames()[0] ? blindsFromNames() : blindsFromDealer()
  const sbPos = sbEvidence || (sbFallback !== bbEvidence ? sbFallback : undefined)
  const bbPos = bbEvidence || (bbFallback !== sbPos ? bbFallback : undefined)
  const postBlind = (p, amount) => {
    if (!p) return
    const blind = Math.min(amount, posState[p].chips)
    posState[p].betBalance = blind
    posState[p].chips -= blind
    if (posState[p].chips === 0) posState[p].isAllIn = true
  }
  if (sbPos || bbPos) {
    postBlind(sbPos, smallBlind)
    postBlind(bbPos, smallBlind * 2)
    currentBet = smallBlind * 2
  }

  // ----- step -----
  const steps = []
  const snapshotPositions = () => {
    const out = {}
    for (let i = 1; i <= 9; i++) {
      const s = posState[i]
      out[i] = {
        user: s.user ? { userName: s.user.userName } : undefined,
        betBalance: s.betBalance || 0,
        chips: s.chips ?? 0,
        isFold: s.isFold || false,
        namePos: s.namePos || '',
        cards: s.cards,
        isPlaying: s.isPlaying || false,
        winBalance: s.winBalance || 0,
        action: s.action || '',
        resultCard: s.resultCard || null,
        isAllIn: s.isAllIn || false,
      }
    }
    return out
  }
  const addStep = (label, { isFinal = false } = {}) => {
    steps.push({
      label,
      round,
      roundLabel: ROUND_LABELS[round],
      positions: snapshotPositions(),
      table: {
        flop: board.flop || null,
        turn: board.turn || null,
        river: board.river || null,
        currentBet: currentBet || 0,
      },
      pot: pot > 0 ? [{ users: [], balance: pot, isHavePlayerAllIn: false }] : [],
      isFinal,
    })
  }

  // ----- chuyển vòng -----
  const collectBets = () => {
    inHand().forEach((p) => {
      pot += posState[p].betBalance || 0
      posState[p].betBalance = 0
      posState[p].action = ''
    })
    currentBet = 0
    acted = new Set()
  }

  const streetLabel = (street) => (street === 'flop'
    ? `Flop - ${(boardFromLog.flop || []).join(' ')}`
    : `${ROUND_LABELS[street]} - ${boardFromLog[street]}`)

  // Lật vòng tiếp theo nếu log có. Trả về false khi log không có vòng đó.
  const dealNextStreet = () => {
    const next = ROUNDS[ROUNDS.indexOf(round) + 1]
    if (!['flop', 'turn', 'river'].includes(next) || !boardFromLog[next]) return false
    board[next] = clone(boardFromLog[next])
    round = next
    addStep(streetLabel(next))
    return true
  }

  // Lật liên tiếp các lá còn lại có trong log (chạy board khi không còn ai action được).
  const runOutBoard = () => {
    while (dealNextStreet()) { /* lật tiếp */ }
  }

  const endRound = () => {
    collectBets()
    if (nonFolded().length <= 1) {
      handOver = true
      return
    }
    if (canAct().length <= 1) {
      runOutBoard()
      return
    }
    dealNextStreet()
  }

  const isRoundComplete = () => {
    if (nonFolded().length <= 1) return true
    const live = canAct()
    return live.every((p) => acted.has(p) && posState[p].betBalance >= currentBet)
  }

  const raiseTo = (position) => {
    if (posState[position].betBalance > currentBet) {
      currentBet = posState[position].betBalance
      // mức cược bị nâng: ai đã action trước đó phải action lại
      acted = new Set([position])
    }
  }

  // ----- chạy action -----
  addStep('Bắt đầu')
  addStep('Pre-flop')

  actions.forEach((action) => {
    if (handOver) return
    const position = seats.find((p) => posState[p].isPlaying && posState[p].user?.userName === action.user)
    if (!position) {
      addStep(`${action.user} ${action.action}`)
      return
    }
    const pos = posState[position]

    // Người đã action và đã theo đủ mức cược mà lại action tiếp → server đã sang vòng
    // mới (log lệch với quy tắc). Đóng vòng hiện tại để không dồn action sai vòng.
    if (acted.has(position) && !pos.isAllIn && pos.betBalance >= currentBet) {
      warnings.push(`${round}: ${action.user} action lại khi vòng đã đủ → tự đóng vòng`)
      endRound()
      if (handOver) return
    }

    pos.action = action.action
    acted.add(position)

    switch (action.action) {
      case 'fold':
        pos.isFold = true
        break
      case 'call': {
        const spend = Math.max(0, Math.min(currentBet - pos.betBalance, pos.chips))
        pos.chips -= spend
        pos.betBalance += spend
        if (pos.chips === 0) pos.isAllIn = true
        break
      }
      case 'bet':
      case 'raise': {
        const spend = Math.max(0, Math.min(Number(action.amount || 0) - pos.betBalance, pos.chips))
        pos.chips -= spend
        pos.betBalance += spend
        if (pos.chips === 0) pos.isAllIn = true
        raiseTo(position)
        break
      }
      case 'all-in': {
        // amount của all-in = số chip bỏ thêm (cả stack), hoặc 0 nếu all-in khép vòng.
        // Ưu tiên amount khi có: khớp cả ván có nạp tiền giữa ván và ghế ẩn (không rõ chip).
        const amount = Number(action.amount || 0)
        const spend = amount > 0 ? Math.min(amount, pos.chips) : (pos.isGhost ? 0 : pos.chips)
        pos.betBalance += spend
        pos.chips -= spend
        pos.isAllIn = true
        raiseTo(position)
        break
      }
      default:
        // check: không đổi chip
        break
    }

    const label = action.action === 'raise'
      ? `${action.user} raise to ${pos.betBalance}`
      : `${action.user} ${action.action}`
    addStep(label)

    if (action.action === 'fold') pos.action = ''

    if (isRoundComplete()) endRound()
  })

  // ----- kết thúc -----
  if (result.table.finish) {
    // Server đã chạy board (vd mọi người all-in) mà action không khép vòng cuối.
    if (!handOver && nonFolded().length >= 2) {
      if (canAct().length > 1 && round !== 'river') warnings.push(`${round}: hết action nhưng vòng chưa khép`)
      collectBets()
      runOutBoard()
    } else if (!handOver) {
      collectBets()
    }
    const isShowDown = nonFolded().length >= 2
    for (let i = 1; i <= 9; i++) {
      const src = result.position?.[i]
      if (src?.user && posState[i].user) {
        posState[i].winBalance = src.winBalance || 0
        posState[i].resultCard = src.resultCard || null
      }
    }
    if (isShowDown) round = 'showdown'
    addStep(isShowDown ? 'Showdown' : 'Kết thúc', { isFinal: true })
  }

  return { setting, dealer: dealerPosition, players, steps, warnings }
}

module.exports = { normalizeData, ROUNDS, ROUND_LABELS }
