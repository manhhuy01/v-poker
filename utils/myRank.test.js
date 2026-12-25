const { buildMyRank } = require('./myRank')

const row = (rank, userName, net, isMe = false) => ({ rank, userName, net, hands: 5, isMe })
const build = (rows, totalPlayers = 12) => buildMyRank({ days: 7, totalPlayers, rows })

test('mờ dần theo khoảng cách, câu so kè với người ngay trên', () => {
  const r = build([row(3, 'lan', 2150), row(4, 'minh', 3000), row(5, 'tuan', 1780, true), row(6, 'hoa', 900), row(7, 'nam', -40)])
  expect(r.rows.map((x) => x.opacity)).toEqual([0.3, 0.6, 1, 0.6, 0.3])
  expect(r.hint).toBe('Còn kém minh 1.220 chip')
  expect(r.me.rank).toBe(5)
})

test('hạng 1, cuối bảng', () => {
  const first = build([row(1, 'tuan', 9, true), row(2, 'a', 5), row(3, 'b', 1)])
  expect([first.hint, ...first.rows.map((x) => x.opacity)]).toEqual(['Bạn đang dẫn đầu', 1, 0.6, 0.3])
  expect(build([row(11, 'a', -5), row(12, 'tuan', -9, true)]).hint).toBe('Còn kém a 4 chip')
})

test('đồng hạng với người trên hoặc dưới', () => {
  expect(build([row(1, 'a', 5), row(1, 'tuan', 5, true)]).hint).toBe('Đang đồng hạng với a')
  expect(build([row(1, 'tuan', 5, true), row(1, 'b', 5)]).hint).toBe('Đang đồng hạng với b')
})

test('chỉ có một mình', () => {
  expect(build([row(1, 'tuan', 5, true)], 1).hint).toBe('Chưa có ai để so kè')
})

test('ẩn khối: chưa có ván trong kỳ, API lỗi, API cũ', () => {
  expect(build([])).toBeNull()
  expect(buildMyRank(null)).toBeNull()
  expect(buildMyRank(undefined)).toBeNull()
})
