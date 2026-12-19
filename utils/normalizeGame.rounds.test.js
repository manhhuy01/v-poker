const { normalizeData } = require('./normalizeGame')

// Dựng poker_log.data tối giản. seats: [{ name, chips, namePos }] theo thứ tự ghế 1..n.
// Blind 1/2. Ghế 1 là D, ghế 2 SB, ghế 3 BB (bàn 2 người: ghế 1 D/BB, ghế 2 SB).
const makeGame = ({ seats, actions, board = {}, finish = true, isShowDown = false }) => {
  const position = {}
  seats.forEach((s, i) => {
    position[i + 1] = {
      user: { userName: s.name, startBalance: s.chips, accBalance: s.chips },
      namePos: s.namePos || '',
      isPlaying: true,
      cards: ['2c', '3d'],
      betBalance: 0,
      winBalance: s.win || 0,
    }
  })
  return {
    setting: { smallBlind: 1 },
    table: {
      flop: board.flop || null,
      turn: board.turn || null,
      river: board.river || null,
      finish,
      isShowDown,
      actions: actions.map(([user, action, amount = 0]) => ({ user, action, amount })),
    },
    position,
  }
}

const THREE = [
  { name: 'a', chips: 100, namePos: 'D' },
  { name: 'b', chips: 100, namePos: 'SB' },
  { name: 'c', chips: 100, namePos: 'BB' },
]
const FULL_BOARD = { flop: ['As', 'Kd', '2c'], turn: '7h', river: '9s' }

const labels = (steps) => steps.map((s) => s.label)
const roundOf = (steps, label, from = 0) => steps.find((s, i) => i >= from && s.label === label)?.round
const chipsOf = (step, name) => Object.values(step.positions).find((p) => p.user?.userName === name)?.chips
const betOf = (step, name) => Object.values(step.positions).find((p) => p.user?.userName === name)?.betBalance

describe('normalizeData - chia vòng', () => {
  it('vòng check hết (tổng cược 0) vẫn sang vòng sau', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD,
      isShowDown: true,
      actions: [
        ['a', 'call', 2], ['b', 'call', 2], ['c', 'check'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'],
      ],
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'a call', 'b call', 'c check',
      'Flop - As Kd 2c', 'b check', 'c check', 'a check',
      'Turn - 7h', 'b check', 'c check', 'a check',
      'River - 9s', 'b check', 'c check', 'a check',
      'Showdown',
    ])
    expect(steps.map((s) => s.round)).toEqual([
      'pre-flop', 'pre-flop', 'pre-flop', 'pre-flop', 'pre-flop',
      'flop', 'flop', 'flop', 'flop',
      'turn', 'turn', 'turn', 'turn',
      'river', 'river', 'river', 'river',
      'showdown',
    ])
    expect(steps[steps.length - 1].isFinal).toBe(true)
    expect(steps[steps.length - 1].pot[0].balance).toBe(6)
    expect(steps[steps.length - 1].roundLabel).toBe('Showdown')
  })

  it('BB được check option pre-flop: chưa sang flop khi mọi người chỉ limp', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD,
      actions: [['a', 'call', 2], ['b', 'call', 2], ['c', 'check'], ['b', 'bet', 2], ['c', 'fold'], ['a', 'fold']],
    }))
    // sau a call, b call: BB (c) chưa action → vẫn pre-flop
    expect(roundOf(steps, 'b call')).toBe('pre-flop')
    expect(steps[steps.indexOf(steps.find((s) => s.label === 'b call')) + 1].label).toBe('c check')
    expect(roundOf(steps, 'c check')).toBe('pre-flop')
    expect(roundOf(steps, 'b bet')).toBe('flop')
  })

  it('BB raise khi mọi người limp → người đã limp phải action lại', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD,
      actions: [['a', 'call', 2], ['b', 'call', 2], ['c', 'raise', 6], ['a', 'call', 6], ['b', 'call', 6], ['b', 'check']],
      finish: false,
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'a call', 'b call', 'c raise to 6', 'a call', 'b call',
      'Flop - As Kd 2c', 'b check',
    ])
    const flop = steps.find((s) => s.label.startsWith('Flop'))
    expect(flop.pot[0].balance).toBe(18)
  })

  it('raise rồi re-raise → người action trước phải action lại, vòng chỉ khép khi cược bằng nhau', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD,
      finish: false,
      actions: [
        ['a', 'call', 2], ['b', 'call', 2], ['c', 'check'],
        // flop
        ['b', 'bet', 4], ['c', 'raise', 12], ['a', 'call', 12],
        ['b', 'raise', 30], ['c', 'call', 30], ['a', 'fold'],
        // turn
        ['b', 'check'],
      ],
    }))
    const idx = (label, from = 0) => steps.findIndex((s, i) => i >= from && s.label === label)
    const flopIdx = idx('Flop - As Kd 2c')
    // sau a call 12, b mới chỉ cược 4 → chưa khép vòng
    expect(roundOf(steps, 'a call', flopIdx)).toBe('flop')
    expect(steps[idx('a call', flopIdx) + 1].label).toBe('b raise to 30')
    // c phải action lại sau re-raise của b
    expect(steps[idx('b raise to 30') + 1].label).toBe('c call')
    expect(betOf(steps[idx('c call', flopIdx)], 'c')).toBe(30)
    // a fold là action cuối → sang turn
    expect(steps[idx('a fold') + 1].label).toBe('Turn - 7h')
    const turn = steps[idx('Turn - 7h')]
    expect(turn.pot[0].balance).toBe(6 + 30 + 30 + 12)
    expect(chipsOf(turn, 'a')).toBe(86)
    expect(chipsOf(turn, 'b')).toBe(68)
    expect(chipsOf(turn, 'c')).toBe(68)
  })

  it('all-in sớm rồi chạy board: lật flop/turn/river liên tiếp rồi showdown', () => {
    const { steps } = normalizeData(makeGame({
      seats: [
        { name: 'a', chips: 50, namePos: 'D' },
        { name: 'b', chips: 30, namePos: 'SB' },
        { name: 'c', chips: 100, namePos: 'BB' },
      ],
      board: FULL_BOARD,
      isShowDown: true,
      // b all-in 29 (đã có blind 1), c call khép vòng; chỉ còn c có chip → chạy board
      actions: [['a', 'fold'], ['b', 'all-in', 29], ['c', 'call', 30]],
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'a fold', 'b all-in', 'c call',
      'Flop - As Kd 2c', 'Turn - 7h', 'River - 9s', 'Showdown',
    ])
    const last = steps[steps.length - 1]
    expect(last.round).toBe('showdown')
    expect(last.pot[0].balance).toBe(60)
    expect(chipsOf(last, 'b')).toBe(0)
    expect(chipsOf(last, 'c')).toBe(70)
  })

  it('all-in giữa vòng, người còn lại call khép vòng (amount 0) → chạy board', () => {
    const { steps } = normalizeData(makeGame({
      seats: [
        { name: 'a', chips: 40, namePos: 'D' },
        { name: 'b', chips: 100, namePos: 'SB' },
      ],
      board: FULL_BOARD,
      isShowDown: true,
      // bàn 2 người: SB = b (ghế 2), BB = a (D)
      actions: [['b', 'call', 2], ['a', 'check'], ['b', 'bet', 10], ['a', 'all-in', 38], ['b', 'call', 0]],
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'b call', 'a check',
      'Flop - As Kd 2c', 'b bet', 'a all-in', 'b call',
      'Turn - 7h', 'River - 9s', 'Showdown',
    ])
    const last = steps[steps.length - 1]
    expect(last.pot[0].balance).toBe(80)
    expect(chipsOf(last, 'b')).toBe(60)
  })

  it('fold hết còn 1 người giữa chừng → kết thúc ngay, không lật vòng sau dù log có lá (show bài)', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD, // dealer bấm show bài sau khi ván kết thúc
      actions: [['a', 'call', 2], ['b', 'call', 2], ['c', 'check'], ['b', 'bet', 4], ['c', 'fold'], ['a', 'fold']],
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'a call', 'b call', 'c check',
      'Flop - As Kd 2c', 'b bet', 'c fold', 'a fold', 'Kết thúc',
    ])
    const last = steps[steps.length - 1]
    expect(last.isFinal).toBe(true)
    expect(last.round).toBe('flop')
    expect(last.table.turn).toBe(null)
    expect(last.pot[0].balance).toBe(10)
  })

  it('fold hết ở pre-flop → kết thúc, không có flop', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      actions: [['a', 'fold'], ['b', 'fold']],
    }))
    expect(labels(steps)).toEqual(['Bắt đầu', 'Pre-flop', 'a fold', 'b fold', 'Kết thúc'])
    expect(steps[steps.length - 1].round).toBe('pre-flop')
    expect(steps[steps.length - 1].pot[0].balance).toBe(3)
  })

  it('ván bị thu hồi giữa vòng → dừng ở vòng cuối có thật, không có bước kết thúc', () => {
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: { flop: ['As', 'Kd', '2c'] },
      finish: false,
      actions: [['a', 'call', 2], ['b', 'call', 2], ['c', 'check'], ['b', 'bet', 4]],
    }))
    expect(labels(steps)).toEqual([
      'Bắt đầu', 'Pre-flop', 'a call', 'b call', 'c check', 'Flop - As Kd 2c', 'b bet',
    ])
    const last = steps[steps.length - 1]
    expect(last.round).toBe('flop')
    expect(last.isFinal).toBe(false)
    expect(steps.some((s) => s.round === 'turn' || s.round === 'showdown')).toBe(false)
  })

  it('người rời bàn giữa ván (không còn ghế trong log) vẫn được tính vào pot và lượt action', () => {
    const game = makeGame({
      seats: THREE,
      board: FULL_BOARD,
      isShowDown: true,
      actions: [
        ['a', 'call', 2], ['x', 'call', 2], ['b', 'call', 2], ['c', 'check'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'], ['x', 'fold'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'],
        ['b', 'check'], ['c', 'check'], ['a', 'check'],
      ],
    })
    const { steps } = normalizeData(game)
    // x chưa action ở flop thì chưa sang turn
    expect(roundOf(steps, 'x fold')).toBe('flop')
    expect(labels(steps).filter((l) => /^(Flop|Turn|River)/.test(l))).toHaveLength(3)
    expect(steps[steps.length - 1].pot[0].balance).toBe(8)
  })

  it('blind theo bằng chứng trong log khi tên vị trí bị lệch (SB đã rời bàn)', () => {
    // Log ghi SB/BB cho b/c nhưng thực tế x (đã rời bàn) là SB: x fold amount 1, b là BB (check).
    const { steps } = normalizeData(makeGame({
      seats: THREE,
      board: FULL_BOARD,
      finish: false,
      actions: [['c', 'call', 2], ['a', 'call', 2], ['x', 'fold', 1], ['b', 'check'], ['b', 'check']],
    }))
    const preflop = steps.find((s) => s.label === 'Pre-flop')
    expect(betOf(preflop, 'b')).toBe(2)
    expect(betOf(preflop, 'c')).toBe(0)
    const flop = steps.find((s) => s.label.startsWith('Flop'))
    expect(flop.pot[0].balance).toBe(7)
    expect(roundOf(steps, 'b check')).toBe('pre-flop')
  })
})
