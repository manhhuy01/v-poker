const c = require('./recapCopy')
const userFixture = require('../mocks/recap/user.json')
const tableFixture = require('../mocks/recap/table.json')

// giống mapUserRecap ở api/recap.js (rate đã là 0..1 trong fixture)
const user = (over = {}) => ({ ...userFixture, ...over })
const keys = (slides) => slides.map((s) => s.key)

describe('format', () => {
  test('fmt dùng dấu chấm ngăn cách hàng nghìn', () => {
    expect(c.fmt(1234567)).toBe('1.234.567')
    expect(c.fmt(-315000)).toBe('-315.000')
    expect(c.signed(482000)).toBe('+482.000')
    expect(c.signed(0)).toBe('0')
  })
  test('compact', () => {
    expect(c.compact(96400000)).toBe('96,4 tr')
    expect(c.compact(2000000000)).toBe('2 tỷ')
    expect(c.compact(15000)).toBe('15k')
  })
  test('fmtDate / monthNumber', () => {
    expect(c.fmtDate('2026-03-14')).toBe('14/03/2026')
    expect(c.monthNumber(3)).toBe(3)
    expect(c.monthNumber('2026-03')).toBe(3)
  })
  test('parseCard', () => {
    expect(c.parseCard('Ah')).toEqual({ rank: 'A', suit: '♥', red: true })
    expect(c.parseCard('Ts')).toEqual({ rank: '10', suit: '♠', red: false })
    expect(c.parseCard('x')).toBeNull()
  })
})

describe('pickPersona', () => {
  const p = (style) => c.pickPersona(style)?.key
  test('null khi không có dữ liệu', () => {
    expect(c.pickPersona(null)).toBeNull()
    expect(c.pickPersona({ foldRate: null, raiseRate: null, allInRate: null, showdownRate: null })).toBeNull()
  })
  test('all-in nhiều -> Con bạc all-in', () => expect(p({ foldRate: 0.7, raiseRate: 0.1, allInRate: 0.2, showdownRate: 0.2 })).toBe('allin'))
  test('fold nhiều, ít raise -> Tảng đá', () => expect(p({ foldRate: 0.75, raiseRate: 0.05, allInRate: 0.01, showdownRate: 0.1 })).toBe('rock'))
  test('raise nhiều -> Máy ủi', () => expect(p({ foldRate: 0.3, raiseRate: 0.35, allInRate: 0.05, showdownRate: 0.3 })).toBe('maniac'))
  test('showdown nhiều, ít raise -> Thám tử', () => expect(p({ foldRate: 0.3, raiseRate: 0.1, allInRate: 0.02, showdownRate: 0.5 })).toBe('station'))
  test('chặt + hung -> Cáo già', () => expect(p({ foldRate: 0.55, raiseRate: 0.22, allInRate: 0.03, showdownRate: 0.25 })).toBe('fox'))
  test('ít fold -> Khách du lịch', () => expect(p({ foldRate: 0.2, raiseRate: 0.1, allInRate: 0.02, showdownRate: 0.3 })).toBe('tourist'))
  test('còn lại -> cân bằng', () => expect(p({ foldRate: 0.4, raiseRate: 0.1, allInRate: 0.02, showdownRate: 0.3 })).toBe('balanced'))
  test('chỉ có một vài field', () => expect(p({ foldRate: null, raiseRate: null, allInRate: 0.3, showdownRate: null })).toBe('allin'))
})

describe('copy theo ngưỡng', () => {
  test('net dương/âm/0 khác nhau', () => {
    expect(c.netCopy(2000000, 'a').title).toBe('Đại gia của bàn')
    expect(c.netCopy(5000, 'a').tone).toBe('pos')
    expect(c.netCopy(-5000, 'a').title).toBe('Hơi âm một chút')
    expect(c.netCopy(-5000000, 'a').title).toBe('Nhà tài trợ kim cương')
    expect(c.netCopy(0, 'a').title).toBe('Hoà vốn tuyệt đối')
  })
  test('giờ chơi', () => {
    expect(c.hourCopy(2).tag).toBe('Cú đêm thứ thiệt')
    expect(c.hourCopy(23).tag).toBe('Cú đêm thứ thiệt')
    expect(c.hourCopy(10).tag).toBe('Giờ hành chính')
    expect(c.hourCopy(15).tag).toBe('Giờ hành chính')
    expect(c.hourCopy(20).tag).toBe('Tan làm là lên bàn')
  })
  test('rebuys', () => {
    expect(c.rebuyCopy(0).title).toBe('Ví chặt như két sắt')
    expect(c.rebuyCopy(2).title).toBe('Nạp nhẹ cho vui')
    expect(c.rebuyCopy(12).title).toBe('ATM di động')
  })
  test('số ván', () => {
    expect(c.handsCopy(50, 'a').title).toBe('Khách vãng lai chính hiệu')
    expect(c.handsCopy(6000, 'a').title).toBe('Cư dân thường trú của bàn')
  })
  test('rank: nhất / bét', () => {
    expect(c.rankCopy(1, 9, 'a')).toMatch(/Số 1|Vua/)
    expect(c.rankCopy(9, 9, 'a')).toMatch(/Đội sổ|Bét bảng/)
  })
  test('biến thể ổn định theo userName', () => {
    expect(c.winRateCopy(0.1, 'huy')).toBe(c.winRateCopy(0.1, 'huy'))
  })
})

describe('buildUserSlides', () => {
  test('đủ dữ liệu: mở đầu intro, kết thúc summary', () => {
    const s = c.buildUserSlides(user())
    expect(s[0].key).toBe('intro')
    expect(s[s.length - 1].key).toBe('summary')
    expect(keys(s)).toEqual(expect.arrayContaining(['net', 'balanceChart', 'biggestWin', 'worstLoss', 'style', 'luckyCards', 'nemesis', 'victim', 'rebuys', 'rank']))
    expect(new Set(keys(s)).size).toBe(s.length)
  })
  test('đã đăng nhập: có link replay', () => {
    const s = c.buildUserSlides(user(), { replayHref: (id) => `/report/game/${id}` })
    expect(s.find((x) => x.key === 'biggestWin').link.href).toBe('/report/game/10234')
    expect(s.find((x) => x.key === 'worstLoss').link.href).toBe('/report/game/11877')
    expect(s.find((x) => x.key === 'bestHand').link.href).toBe('/report/game/12001')
  })
  test('chưa đăng nhập: ẩn link replay, vẫn giữ số tiền + ngày', () => {
    const s = c.buildUserSlides(user())
    expect(s.filter((x) => x.link)).toEqual([])
    const win = s.find((x) => x.key === 'biggestWin')
    expect(win.big).toBe('+482.000')
    expect(win.title).toBe('Ngày 14/03/2026')
    expect(s.find((x) => x.key === 'worstLoss').big).toBe('-315.000')
  })
  test('bỏ qua slide khi field null', () => {
    const s = c.buildUserSlides(user({
      biggestWin: null, worstLoss: null, luckyHoleCards: null, bestHand: null, tableMate: null,
      nemesis: null, victim: null, favoriteHour: null, net: null, balanceSeries: [], rank: null,
      style: { foldRate: null, raiseRate: null, allInRate: null, showdownRate: null },
      rebuys: { count: 0, total: 0 }, longestWinStreak: null, longestLoseStreak: null, activeDays: null,
    }))
    expect(keys(s)).toEqual(['intro', 'hands', 'winRate', 'summary'])
  })
  test('net âm -> theme rose', () => {
    const s = c.buildUserSlides(user({ net: -2000000 }))
    const net = s.find((x) => x.key === 'net')
    expect(net.theme).toBe('rose')
    expect(net.tone).toBe('neg')
  })
  test('bestHand hiện tên tiếng Việt theo key, lucky có combo', () => {
    const s = c.buildUserSlides(user())
    const best = s.find((x) => x.key === 'bestHand')
    expect(best.big).toBe('Cù lũ')
    expect(best.title).toContain('Full House')
    expect(s.find((x) => x.key === 'luckyCards').title).toContain('AKs')
    const unknown = c.buildUserSlides(user({ bestHand: { name: 'Mystery', key: 'xyz', pokerLogId: 1, date: '2026-01-02' } }))
    expect(unknown.find((x) => x.key === 'bestHand').big).toBe('Mystery')
  })
  test('raise/allIn null (chưa log action) vẫn ra persona', () => {
    const s = c.buildUserSlides(user({ style: { foldRate: 0.7, raiseRate: null, allInRate: null, showdownRate: 0.2 } }))
    const st = s.find((x) => x.key === 'style')
    expect(st.big).toBe('Tảng đá')
    expect(st.lines[0]).toBe('Fold 70% · Showdown 20%')
  })
  test('null data -> []', () => expect(c.buildUserSlides(null)).toEqual([]))
})

describe('hasTokenCookie', () => {
  test('nhận cookie token', () => {
    expect(c.hasTokenCookie('token=abc')).toBe(true)
    expect(c.hasTokenCookie('foo=1; token=a=b; bar=2')).toBe(true)
  })
  test('không có / rỗng', () => {
    expect(c.hasTokenCookie('')).toBe(false)
    expect(c.hasTokenCookie('token=; foo=1')).toBe(false)
    expect(c.hasTokenCookie('mytoken=abc')).toBe(false)
    expect(c.hasTokenCookie(undefined)).toBe(false)
  })
})

describe('buildTableSlides', () => {
  test('link pot to nhất chỉ khi đã đăng nhập', () => {
    expect(c.buildTableSlides({ ...tableFixture }).find((x) => x.key === 'biggestPot').link).toBeNull()
    const s = c.buildTableSlides({ ...tableFixture }, { replayHref: (id) => `/report/game/${id}` })
    expect(s.find((x) => x.key === 'biggestPot').link.href).toBe('/report/game/11502')
  })
  test('có award + leaderboard + players cuối', () => {
    const s = c.buildTableSlides({ ...tableFixture })
    expect(keys(s)).toEqual(expect.arrayContaining(['totalHands', 'biggestPot', 'award-allInKing', 'award-comeback', 'leaderboard']))
    expect(s[s.length - 1].key).toBe('players')
    const rows = s.find((x) => x.key === 'leaderboard').extra.rows
    expect(rows[0].userName).toBe('tuan')
  })
  test('award thiếu / key lạ bị bỏ qua', () => {
    const s = c.buildTableSlides({ ...tableFixture, awards: [{ key: 'weird', userName: 'x', value: 1 }], biggestPot: null, busiestDay: null })
    expect(keys(s).some((k) => k.startsWith('award-'))).toBe(false)
    expect(keys(s)).not.toContain('biggestPot')
  })
})
