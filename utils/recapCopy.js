// Recap 2026 — chọn persona + câu chữ cho từng slide (thuần logic, không React).
// Mỗi slide là 1 descriptor: { key, theme, emoji, kicker, big, tone, title, lines, link, extra }
// Slide nào thiếu dữ liệu thì không được tạo (bỏ qua nhẹ nhàng).

// ---------- format ----------
function fmt(n) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '0'
  const s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return (n < 0 ? '-' : '') + s
}
const signed = (n) => (n > 0 ? '+' : '') + fmt(n)
function compact(n) {
  const a = Math.abs(n)
  const sign = n < 0 ? '-' : ''
  const trim = (x) => x.toFixed(1).replace(/\.0$/, '').replace('.', ',')
  if (a >= 1e9) return sign + trim(a / 1e9) + ' tỷ'
  if (a >= 1e6) return sign + trim(a / 1e6) + ' tr'
  if (a >= 1e4) return sign + trim(a / 1e3) + 'k'
  return fmt(n)
}
const pct = (r) => Math.round(r * 100) + '%'
function fmtDate(d) {
  if (!d || typeof d !== 'string') return ''
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})/)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : d
}
function monthNumber(month) {
  if (typeof month === 'number') return month
  if (typeof month === 'string') {
    const m = month.match(/(\d{1,2})$/) // '2026-03' | '3'
    return m ? Number(m[1]) : null
  }
  return null
}

// ---------- chọn biến thể ổn định theo userName (screenshot lại vẫn giống) ----------
function hash(str) {
  let h = 0
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0
  return Math.abs(h)
}
const pick = (seed, key, variants) => variants[hash(`${seed}:${key}`) % variants.length]
const fill = (tpl, vars) => tpl.replace(/\{(\w+)\}/g, (_, k) => (vars[k] !== undefined ? vars[k] : ''))

// ---------- persona ----------
const PERSONAS = {
  allin: { key: 'allin', name: 'Con bạc all-in', emoji: '🎰', desc: 'Gặp bài gì cũng đẩy hết. Nút "All-in" chắc mòn vân tay của bạn rồi.' },
  rock: { key: 'rock', name: 'Tảng đá', emoji: '🪨', desc: 'Fold, fold và fold. Cả bàn tưởng bạn AFK, ai ngờ bạn đang… chờ AA.' },
  maniac: { key: 'maniac', name: 'Máy ủi', emoji: '🚜', desc: 'Raise như không có ngày mai. Bàn nào có bạn là pot phình to như bánh bao.' },
  station: { key: 'station', name: 'Thám tử tò mò', emoji: '🕵️', desc: 'Call tới river chỉ để xem người ta cầm gì. Tò mò là có thật, tiền mất cũng có thật.' },
  fox: { key: 'fox', name: 'Cáo già', emoji: '🦊', desc: 'Kén bài nhưng đã vào là đánh. Cả bàn nhìn bạn raise là run tay.' },
  tourist: { key: 'tourist', name: 'Khách du lịch', emoji: '🏖️', desc: 'Pot nào cũng ghé chơi một chút. Đi đâu cũng được, miễn là có bài.' },
  balanced: { key: 'balanced', name: 'Thiền sư cân bằng', emoji: '🧘', desc: 'Không quá chặt, không quá lỏng. Đọc vị bạn khó như đọc điều khoản sử dụng.' },
}

function pickPersona(style) {
  if (!style) return null
  const { foldRate: f, raiseRate: r, allInRate: a, showdownRate: s } = style
  if ([f, r, a, s].every((v) => v === null || v === undefined)) return null
  const has = (v) => typeof v === 'number'
  if (has(a) && a >= 0.12) return PERSONAS.allin
  if (has(f) && f >= 0.65 && (!has(r) || r < 0.15)) return PERSONAS.rock
  if (has(r) && r >= 0.3) return PERSONAS.maniac
  if (has(s) && s >= 0.45 && (!has(r) || r < 0.2)) return PERSONAS.station
  if (has(f) && has(r) && f >= 0.45 && r >= 0.18) return PERSONAS.fox
  if (has(f) && f < 0.3) return PERSONAS.tourist
  return PERSONAS.balanced
}

// ---------- copy theo ngưỡng ----------
function handsCopy(played, seed) {
  if (played < 100) return { title: 'Khách vãng lai chính hiệu', line: pick(seed, 'h0', ['Ghé bàn như ghé quán cà phê: ngồi chút rồi về.', 'Số ván ít tới mức dealer chưa kịp nhớ mặt.']) }
  if (played < 500) return { title: 'Chơi cho vui thôi mà', line: pick(seed, 'h1', ['Đủ để biết luật, chưa đủ để nghiện. Chưa thôi nhé.', 'Kiểu "chơi một ván rồi ngủ" mà ván nào cũng thành mười ván.']) }
  if (played < 2000) return { title: 'Thành viên chăm chỉ', line: pick(seed, 'h2', ['Bàn mà vắng bạn là thấy thiếu thiếu.', 'Đều đặn hơn cả lịch tập gym của bạn.']) }
  if (played < 5000) return { title: 'Nghiện thật rồi', line: pick(seed, 'h3', ['Số ván này đủ để sếp hỏi "dạo này em bận gì thế?".', 'Bạn không chơi poker, poker chơi bạn.']) }
  return { title: 'Cư dân thường trú của bàn', line: pick(seed, 'h4', ['Nên đóng tiền điện cho bàn luôn đi.', 'Bàn này nên đặt tên theo bạn.']) }
}

function winRateCopy(wr, seed) {
  if (wr >= 0.35) return pick(seed, 'wr4', ['Thắng nhiều thế này, cả bàn nên kiểm tra tay áo bạn.', 'Thần bài tái thế, xin chữ ký.'])
  if (wr >= 0.25) return pick(seed, 'wr3', ['Thắng đều tay. Ai ngồi cạnh bạn cũng thấy lạnh gáy.', 'Không phải thần bài, nhưng là hàng xóm của thần bài.'])
  if (wr >= 0.15) return pick(seed, 'wr2', ['Thắng thua bình thường thôi, đừng ai nói gì.', 'Đủ để khoe, chưa đủ để kiêu.'])
  return pick(seed, 'wr1', ['Thua nhiều hơn thắng, nhưng tinh thần thì luôn all-in.', 'Bạn chơi poker vì đam mê. Chắc chắn không phải vì tiền.'])
}

function netCopy(net, seed) {
  if (net === 0) return { title: 'Hoà vốn tuyệt đối', line: 'Chơi cả năm để… về lại vạch xuất phát. Một kiểu thiền.', tone: null }
  if (net >= 1000000) return { title: 'Đại gia của bàn', line: pick(seed, 'n4', ['Tết này bạn bao cả bàn đi ăn nhé. Không bàn cãi.', 'Ví dày lên, bạn bè mỏng đi.']), tone: 'pos' }
  if (net > 0) return { title: 'Có lãi, nhẹ thôi', line: pick(seed, 'n3', ['Đủ tiền trà sữa cả năm. Khiêm tốn mà hiệu quả.', 'Lãi đấy, nhưng đừng vội nghỉ việc.']), tone: 'pos' }
  if (net > -1000000) return { title: 'Hơi âm một chút', line: pick(seed, 'n2', ['Coi như đóng học phí poker. Năm sau lấy bằng.', 'Không sao, tiền đi thì tình bạn ở lại.']), tone: 'neg' }
  return { title: 'Nhà tài trợ kim cương', line: pick(seed, 'n1', ['Cả bàn xin cảm ơn sự hào phóng của bạn.', 'Bạn không thua, bạn đang đầu tư dài hạn vào tình bạn.']), tone: 'neg' }
}

function hourCopy(h) {
  if (h >= 0 && h < 5) return { tag: 'Cú đêm thứ thiệt', emoji: '🦉', line: 'Giờ này người ta ngủ, bạn thì đang chờ river.' }
  if (h < 9) return { tag: 'Chim sớm', emoji: '🐓', line: 'Đánh bài trước giờ đánh răng. Kỷ luật đáng nể.' }
  if (h < 12) return { tag: 'Giờ hành chính', emoji: '💼', line: 'Sếp ơi, bạn ấy đang "họp". Họp với 2 lá bài.' }
  if (h < 14) return { tag: 'Nghỉ trưa có tâm', emoji: '🍜', line: 'Ăn trưa 10 phút, poker 50 phút.' }
  if (h < 18) return { tag: 'Giờ hành chính', emoji: '💼', line: 'Excel mở bên trái, poker mở bên phải. Ai hiểu thì hiểu.' }
  if (h < 22) return { tag: 'Tan làm là lên bàn', emoji: '🌆', line: 'Giờ vàng của dân văn phòng: cơm xong là chia bài.' }
  return { tag: 'Cú đêm thứ thiệt', emoji: '🦉', line: 'Mai đi làm thì mai tính, giờ phải gỡ đã.' }
}

function activeDaysCopy(days) {
  if (days < 10) return 'Ghé bàn hiếm như sao chổi.'
  if (days < 50) return 'Thỉnh thoảng ghé, đủ để không bị quên tên.'
  if (days < 120) return 'Cứ vài ngày lại thấy bạn. Bàn quen hơi bạn rồi.'
  return 'Gần như ngày nào cũng có mặt. Điểm danh đều hơn đi học.'
}

function rebuyCopy(count) {
  if (count === 0) return { title: 'Ví chặt như két sắt', line: 'Không nạp thêm lần nào. Hoặc là giỏi, hoặc là keo.' }
  if (count <= 3) return { title: 'Nạp nhẹ cho vui', line: 'Vài lần thôi, ai mà chẳng có lúc cháy túi.' }
  if (count < 10) return { title: 'Khách quen của quầy nạp', line: 'Thu ngân bắt đầu nhớ mặt bạn rồi đấy.' }
  return { title: 'ATM di động', line: 'Cả bàn coi bạn là cây rút tiền. Cảm ơn vì đã phục vụ 24/7.' }
}

function rankCopy(rank, total, seed) {
  if (rank === 1) return pick(seed, 'r1', ['Số 1 cả bàn. Năm sau cả bàn sẽ săn bạn.', 'Vua của bàn. Đội vương miện vào và chụp màn hình đi.'])
  if (total && rank === total) return pick(seed, 'rl', ['Đội sổ. Nhưng không có bạn thì ai nuôi cả bàn?', 'Bét bảng, nhưng là bét bảng huyền thoại.'])
  if (rank <= 3) return 'Lên bục rồi đấy! Chỉ thiếu chút nhân phẩm nữa thôi.'
  if (total && rank > total / 2) return 'Nửa dưới bảng xếp hạng. Năm sau phục thù nhé.'
  return 'Giữa bảng: không ai sợ, nhưng cũng không ai dám coi thường.'
}

// ---------- lá bài ----------
const SUITS = { h: { sym: '♥', red: true }, d: { sym: '♦', red: true }, s: { sym: '♠', red: false }, c: { sym: '♣', red: false } }
function parseCard(code) {
  if (typeof code !== 'string' || code.length < 2) return null
  const suit = SUITS[code.slice(-1).toLowerCase()]
  let rank = code.slice(0, -1).toUpperCase()
  if (rank === 'T') rank = '10'
  return suit ? { rank, suit: suit.sym, red: suit.red } : null
}

// ---------- tên tay bài (key từ API) ----------
const HAND_NAMES_VI = {
  highHand: 'Mậu thầu', highCard: 'Mậu thầu', onePair: 'Một đôi', twoPair: 'Thú (2 đôi)', totk: 'Sám cô',
  straight: 'Sảnh', flush: 'Thùng', fullHouse: 'Cù lũ', quad: 'Tứ quý', straightFlush: 'Thùng phá sảnh',
}
const BEST_HAND_LINES = {
  highHand: 'Tay đẹp nhất cả năm là… mậu thầu. Không biết nên khen hay nên thương.',
  highCard: 'Tay đẹp nhất cả năm là… mậu thầu. Không biết nên khen hay nên thương.',
  onePair: 'Một đôi là đỉnh cao cả năm. Khiêm tốn quá trời.',
  twoPair: 'Hai đôi! Năm nay bài vở hơi bị khiêm tốn nhỉ.',
  totk: 'Sám cô lên là cả bàn im re.',
  straight: 'Năm lá nối đuôi nhau, đẹp như xếp hàng mua trà sữa.',
  flush: 'Cả năm lá cùng chất. Đồng phục chỉnh tề.',
  fullHouse: 'Cù lũ! Nhà cửa khang trang, đối thủ ra đường.',
  quad: 'Tứ quý! Xác suất này đáng lẽ để dành mua vé số.',
  straightFlush: 'Thùng phá sảnh! Chụp màn hình đóng khung treo phòng khách đi.',
}

// ---------- link replay ----------
// Trang replay cần đăng nhập: chỉ hiện link khi người xem có cookie token.
function hasTokenCookie(cookieString) {
  if (typeof cookieString !== 'string') return false
  return cookieString.split(';').some((part) => {
    const [k, ...v] = part.trim().split('=')
    return k === 'token' && v.join('=').trim() !== ''
  })
}
// replayHref = null (chưa đăng nhập) -> không có link, nội dung slide vẫn giữ nguyên
const replayLink = (replayHref, id, label) => (replayHref && id ? { href: replayHref(id), label } : null)

// ---------- slides cá nhân ----------
function buildUserSlides(d, { replayHref = null } = {}) {
  if (!d) return []
  const seed = d.userName || ''
  const slides = []
  const push = (s) => slides.push(s)

  push({ key: 'intro', theme: 'violet', emoji: '🃏', kicker: 'V-Poker Recap 2026', big: d.userName, title: 'Năm nay bạn đã chơi thế nào?', lines: ['Chạm phải để xem, chạm trái để quay lại. Chuẩn bị tinh thần nhé 😏'] })

  if (d.hands && d.hands.played > 0) {
    const c = handsCopy(d.hands.played, seed)
    push({ key: 'hands', theme: 'blue', emoji: '🎴', kicker: 'Số ván đã chơi', big: fmt(d.hands.played), title: c.title, lines: [c.line] })
    if (d.hands.winRate !== null && d.hands.winRate !== undefined) {
      push({ key: 'winRate', theme: 'emerald', emoji: '🏆', kicker: 'Tỉ lệ thắng', big: pct(d.hands.winRate), title: `Thắng ${fmt(d.hands.won)} ván, thua ${fmt(d.hands.lost)} ván`, lines: [winRateCopy(d.hands.winRate, seed)] })
    }
  }

  if (d.activeDays !== null && d.activeDays !== undefined) {
    const lines = [activeDaysCopy(d.activeDays)]
    const m = d.busiestMonth && monthNumber(d.busiestMonth.month)
    if (m) lines.push(`Tháng ${m} là tháng "sung" nhất: ${fmt(d.busiestMonth.hands)} ván.`)
    push({ key: 'activeDays', theme: 'amber', emoji: '📅', kicker: 'Số ngày ngồi bàn', big: `${d.activeDays} ngày`, title: 'Chuyên cần là có thật', lines })
  }

  if (d.favoriteHour !== null && d.favoriteHour !== undefined) {
    const c = hourCopy(d.favoriteHour)
    push({ key: 'favoriteHour', theme: 'indigo', emoji: c.emoji, kicker: 'Giờ hay chơi nhất', big: `${d.favoriteHour}h`, title: c.tag, lines: [c.line] })
  }

  if (d.net !== null && d.net !== undefined) {
    const c = netCopy(d.net, seed)
    push({ key: 'net', theme: d.net >= 0 ? 'emerald' : 'rose', emoji: d.net >= 0 ? '💰' : '💸', kicker: 'Lãi / lỗ cả năm', big: signed(d.net), tone: c.tone, title: c.title, lines: [c.line] })
  }

  if (d.balanceSeries && d.balanceSeries.length >= 2) {
    const vals = d.balanceSeries.map((p) => p.balance)
    const max = Math.max(...vals)
    const min = Math.min(...vals)
    push({ key: 'balanceChart', theme: 'slate', emoji: '📈', kicker: 'Hành trình số dư', title: 'Tàu lượn siêu tốc', lines: [`Đỉnh ${signed(max)}, đáy ${signed(min)}. Tim bạn chắc cũng lên xuống y vậy.`], extra: { type: 'chart', series: d.balanceSeries } })
  }

  if (d.biggestWin) {
    push({ key: 'biggestWin', theme: 'emerald', emoji: '🤑', kicker: 'Ván thắng đậm nhất', big: signed(Math.abs(d.biggestWin.amount)), tone: 'pos', title: fmtDate(d.biggestWin.date) ? `Ngày ${fmtDate(d.biggestWin.date)}` : 'Một ngày đẹp trời', lines: [pick(seed, 'bw', ['Ván này chắc bạn kể đi kể lại cả năm rồi.', 'Hôm đó bạn đi đứng cũng khác.'])], link: replayLink(replayHref, d.biggestWin.pokerLogId, 'Xem lại ván huyền thoại ▶') })
  }

  if (d.worstLoss) {
    push({ key: 'worstLoss', theme: 'rose', emoji: '🫠', kicker: 'Ván thua đau nhất', big: '-' + fmt(Math.abs(d.worstLoss.amount)), tone: 'neg', title: fmtDate(d.worstLoss.date) ? `Ngày ${fmtDate(d.worstLoss.date)}` : 'Một ngày không muốn nhớ', lines: [pick(seed, 'wl', ['Đến giờ vẫn còn nằm mơ thấy river hôm đó.', 'Chúng ta không nhắc lại chuyện này nữa. Nhắc vậy thôi.'])], link: replayLink(replayHref, d.worstLoss.pokerLogId, 'Dám xem lại không? ▶') })
  }

  if (d.longestWinStreak || d.longestLoseStreak) {
    const w = d.longestWinStreak || 0
    const l = d.longestLoseStreak || 0
    const title = w >= l ? `Chuỗi thắng dài nhất: ${w} ván liền 🔥` : `Chuỗi thua dài nhất: ${l} ván liền 🧊`
    const line = w >= l ? `Còn chuỗi thua dài nhất là ${l} ván. Thôi, ai mà chẳng có lúc xui.` : `Chuỗi thắng dài nhất chỉ ${w} ván. Cố lên, vũ trụ nợ bạn một chuỗi.`
    push({ key: 'streaks', theme: w >= l ? 'orange' : 'cyan', emoji: w >= l ? '🔥' : '🥶', kicker: w >= l ? 'Phong độ đỉnh cao' : 'Chuỗi ngày đen tối', big: `${Math.max(w, l)} ván`, title, lines: [line] })
  }

  const persona = pickPersona(d.style)
  if (persona) {
    const s = d.style
    const stats = [['Fold', s.foldRate], ['Raise', s.raiseRate], ['All-in', s.allInRate], ['Showdown', s.showdownRate]]
      .filter(([, v]) => typeof v === 'number').map(([k, v]) => `${k} ${pct(v)}`).join(' · ')
    push({ key: 'style', theme: 'fuchsia', emoji: persona.emoji, kicker: 'Phong cách chơi', big: persona.name, title: persona.desc, lines: stats ? [stats] : [] })
  }

  if (d.luckyHoleCards) {
    const cards = d.luckyHoleCards.cards.map(parseCard).filter(Boolean)
    if (cards.length) {
      const n = d.luckyHoleCards.net
      const line = typeof n === 'number' && n < 0
        ? `Gọi là "may mắn" cho vui thôi, chứ cầm nó bạn lỗ ${fmt(Math.abs(n))}. 😅`
        : `Cầm ${fmt(d.luckyHoleCards.hands || 0)} lần, mang về ${signed(n || 0)}. Bùa hộ mệnh đây rồi.`
      const combo = d.luckyHoleCards.combo
      push({ key: 'luckyCards', theme: 'green', emoji: '🍀', kicker: 'Cặp bài hộ mệnh', title: combo ? `${combo}: thấy là tim đập nhanh` : 'Thấy 2 lá này là tim đập nhanh', lines: [line], extra: { type: 'cards', cards } })
    }
  }

  if (d.bestHand) {
    const vn = HAND_NAMES_VI[d.bestHand.key]
    const date = fmtDate(d.bestHand.date)
    push({ key: 'bestHand', theme: 'yellow', emoji: '✨', kicker: 'Tay bài đẹp nhất năm (lúc lật bài)', big: vn || d.bestHand.name, title: [vn && vn !== d.bestHand.name ? d.bestHand.name : '', date ? `ngày ${date}` : ''].filter(Boolean).join(' · '), lines: [BEST_HAND_LINES[d.bestHand.key] || 'Khoảnh khắc này đáng được đóng khung.'], link: replayLink(replayHref, d.bestHand.pokerLogId, 'Xem lại ▶') })
  }

  if (d.tableMate) {
    push({ key: 'tableMate', theme: 'sky', emoji: '👯', kicker: 'Bạn chung bàn nhiều nhất', big: d.tableMate.userName, title: `${fmt(d.tableMate.hands)} ván ngồi chung`, lines: [pick(seed, 'tm', ['Gặp nhau còn nhiều hơn gặp người yêu.', 'Hai người nên làm bạn thân, hoặc kẻ thù. Chưa quyết.'])] })
  }

  if (d.nemesis) {
    push({ key: 'nemesis', theme: 'red', emoji: '😈', kicker: 'Khắc tinh của bạn', big: d.nemesis.userName, title: `Ẵm của bạn ~${fmt(d.nemesis.chipsLost)} chip`, lines: ['Số liệu ước tính thôi, nhưng nỗi đau là thật.', pick(seed, 'nm', [`Thấy ${d.nemesis.userName} vào pot là nên fold cho lành.`, `${d.nemesis.userName} chắc đang cười khi đọc slide này.`, 'Năm sau phục thù nhé. Hoặc đổi bàn.'])] })
  }

  if (d.victim) {
    push({ key: 'victim', theme: 'lime', emoji: '🐑', kicker: 'Con mồi yêu thích', big: d.victim.userName, title: `"Tài trợ" bạn ~${fmt(d.victim.chipsWon)} chip`, lines: ['Con số ước tính, lòng biết ơn thì chính xác tuyệt đối.', pick(seed, 'vc', [`Gửi lời cảm ơn chân thành tới ${d.victim.userName} 🙏`, `${d.victim.userName}: nhà tài trợ chính thức của bạn năm 2026.`, `Mời ${d.victim.userName} ly trà đá đi, người ta nuôi bạn cả năm.`])] })
  }

  if (d.rebuys && (d.rebuys.count > 0 || d.rebuys.total > 0)) {
    const c = rebuyCopy(d.rebuys.count)
    push({ key: 'rebuys', theme: 'orange', emoji: '🏧', kicker: 'Số lần nạp thêm', big: `${d.rebuys.count} lần`, title: c.title, lines: [c.line, `Tổng nạp: ${fmt(d.rebuys.total)} chip.`] })
  }

  if (d.rank) {
    push({ key: 'rank', theme: 'violet', emoji: d.rank.byNet === 1 ? '👑' : '🏅', kicker: 'Hạng lãi/lỗ cả bàn', big: `#${d.rank.byNet}`, title: d.rank.totalPlayers ? `trên ${d.rank.totalPlayers} người chơi` : '', lines: [rankCopy(d.rank.byNet, d.rank.totalPlayers, seed)] })
  }

  push({ key: 'summary', theme: 'summary', extra: { type: 'summary', persona } })
  return slides
}

// ---------- slides cả bàn ----------
const AWARDS = {
  allInKing: { name: 'Vua All-in', emoji: '🎰', fmtValue: (v) => `${fmt(v)} lần all-in`, line: 'Nút all-in là nút yêu thích. Không cần lý do.' },
  mostPatient: { name: 'Kiên nhẫn nhất', emoji: '🧘', fmtValue: (v) => `fold ${pct(v > 1 ? v / 100 : v)} số ván`, line: 'Ngồi im như tượng, chờ thời như cáo.' },
  grinder: { name: 'Cày cuốc nhất', emoji: '⛏️', fmtValue: (v) => `${fmt(v)} ván`, line: 'Chơi nhiều nhất bàn. Có ai kiểm tra giờ ngủ của người này chưa?' },
  luckiest: { name: 'Nhân phẩm vô cực', emoji: '🍀', fmtValue: (v) => `thắng ${pct(v > 1 ? v / 100 : v)} số ván`, line: 'River nào cũng về đúng lá. Đề nghị điều tra.' },
  biggestDonor: { name: 'Mạnh thường quân', emoji: '🎁', fmtValue: (v) => `đóng góp ${fmt(Math.abs(v))} chip`, line: 'Cả bàn xin cúi đầu cảm ơn nhà tài trợ.' },
  comeback: { name: 'Phượng hoàng tái sinh', emoji: '🐦‍🔥', fmtValue: (v) => `gỡ lại ${fmt(Math.abs(v))} chip`, line: 'Tưởng hết cứu, ai ngờ lội ngược dòng ngoạn mục.' },
}

function buildTableSlides(t, { replayHref = null } = {}) {
  if (!t) return []
  const slides = []
  slides.push({ key: 'intro', theme: 'violet', emoji: '🃏', kicker: 'V-Poker Recap 2026', big: 'Cả bàn', title: 'Một năm nhìn lại: ai gánh, ai bị gánh?', lines: ['Chạm phải để xem tiếp 👉'] })
  if (t.totalHands) {
    slides.push({ key: 'totalHands', theme: 'blue', emoji: '🎴', kicker: 'Tổng số ván cả năm', big: fmt(t.totalHands), title: t.totalPlayers ? `${t.totalPlayers} con nghiện cùng góp sức` : 'Cả bàn cùng góp sức', lines: ['Nếu mỗi ván 2 phút thì… thôi đừng tính, buồn lắm.'] })
  }
  if (t.totalPotChips) {
    slides.push({ key: 'totalPot', theme: 'amber', emoji: '🪙', kicker: 'Tổng chip đã đổi chủ', big: compact(t.totalPotChips), title: `${fmt(t.totalPotChips)} chip được ẵm về`, lines: ['Chip chạy vòng vòng quanh bàn, cuối cùng vẫn về túi mấy người quen.'] })
  }
  if (t.biggestPot) {
    const p = t.biggestPot
    slides.push({ key: 'biggestPot', theme: 'emerald', emoji: '💎', kicker: 'Pot to nhất năm', big: fmt(p.amount), tone: 'pos', title: p.winner ? `${p.winner} ôm trọn${fmtDate(p.date) ? ` ngày ${fmtDate(p.date)}` : ''}` : fmtDate(p.date), lines: ['Cả bàn vẫn chưa hết sốc.'], link: replayLink(replayHref, p.pokerLogId, 'Xem lại ván này ▶') })
  }
  if (t.busiestDay) {
    slides.push({ key: 'busiestDay', theme: 'indigo', emoji: '🔥', kicker: 'Ngày cháy nhất', big: fmtDate(t.busiestDay.date), title: `${fmt(t.busiestDay.hands)} ván trong một ngày`, lines: ['Hôm đó không ai làm việc gì khác cả.'] })
  }
  t.awards.forEach((a) => {
    const def = AWARDS[a.key]
    if (!def) return
    slides.push({ key: `award-${a.key}`, theme: 'fuchsia', emoji: def.emoji, kicker: `Giải thưởng: ${def.name}`, big: a.userName, title: typeof a.value === 'number' ? def.fmtValue(a.value) : '', lines: [def.line] })
  })
  const board = [...t.leaderboard].sort((a, b) => (b.net || 0) - (a.net || 0))
  if (board.length) {
    slides.push({ key: 'leaderboard', theme: 'slate', emoji: '🏆', kicker: 'Bảng xếp hạng lãi/lỗ', title: 'Vinh danh & "vinh danh"', lines: [], extra: { type: 'leaderboard', rows: board } })
  }
  slides.push({ key: 'players', theme: 'summary', extra: { type: 'players', rows: board } })
  return slides
}

module.exports = {
  hasTokenCookie,
  HAND_NAMES_VI,
  fmt, signed, compact, pct, fmtDate, monthNumber, parseCard,
  pickPersona, PERSONAS, AWARDS,
  handsCopy, winRateCopy, netCopy, hourCopy, activeDaysCopy, rebuyCopy, rankCopy,
  buildUserSlides, buildTableSlides,
}
