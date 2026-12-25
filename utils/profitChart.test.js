const { buildProfitChart } = require('./profitChart')

const log = (id, type, amount, cumulative_profit) => ({ id, type, amount: `${amount}.00`, created_at: '2026-12-25T10:00:00Z', ...(cumulative_profit === undefined ? {} : { cumulative_profit: `${cumulative_profit}.00` }) })
const profits = (logs) => buildProfitChart(logs).map((p) => p.profit)

test('bắt đầu từ mức tích luỹ trước trang, kết thúc bằng lợi nhuận cả kỳ', () => {
  const logs = [log(12, 'win', 50, 530), log(11, 'lose', 20, 480)]
  expect(profits(logs)).toEqual([500, 480, 530])
  expect(buildProfitChart(logs).map((p) => [p.id, p.game])).toEqual([[0, 0], [11, 1], [12, 2]])
})

test('trang chứa ván đầu kỳ thì bắt đầu từ 0', () => {
  expect(profits([log(2, 'win', 5, -5), log(1, 'lose', 10, -10)])).toEqual([0, -10, -5])
})

test('API cũ chưa trả cumulative_profit: cộng dồn từ 0 như trước', () => {
  expect(profits([log(2, 'win', 50), log(1, 'lose', 20)])).toEqual([0, -20, 30])
})

test('không có ván nào', () => {
  expect(profits([])).toEqual([0])
})
