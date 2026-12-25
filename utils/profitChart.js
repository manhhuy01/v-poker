// Dữ liệu biểu đồ lợi nhuận ở trang report.
const signedAmount = (log) => (log.type === 'lose' ? -1 : 1) * Number(log.amount || 0)

// logs: một trang lịch sử, mới nhất trước. API trả kèm cumulative_profit (lời/lỗ cộng dồn từ đầu
// kỳ tới hết ván đó) nên biểu đồ bắt đầu từ mức trước ván cũ nhất của trang, và điểm cuối ở
// trang 1 đúng bằng lợi nhuận cả kỳ. API cũ chưa có trường này thì bắt đầu từ 0.
const buildProfitChart = (logs) => {
  const ordered = [...logs].reverse()
  const first = ordered[0]
  const start = first && first.cumulative_profit !== undefined ? Number(first.cumulative_profit) - signedAmount(first) : 0
  let profit = start
  const points = ordered.map((log, index) => {
    profit = log.cumulative_profit !== undefined ? Number(log.cumulative_profit) : profit + signedAmount(log)
    return { ...log, game: index + 1, profit, time: new Date(log.created_at).toLocaleTimeString() }
  })
  return [{ game: 0, profit: start, time: '', id: 0 }, ...points]
}

module.exports = { buildProfitChart }
