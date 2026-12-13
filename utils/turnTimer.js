// Tính phần thời gian còn lại của lượt chơi từ deadline do server gửi (không tự đếm độc lập).
// clockOffset = serverNow - giờ client lúc nhận state, để bù lệch đồng hồ giữa máy client và server.
const WARNING_RATIO = 0.25

const getTurnRemaining = ({ turnTimer, clockOffset = 0, now = Date.now() } = {}) => {
  if (!turnTimer || !turnTimer.deadline || !turnTimer.timeoutSec) return null
  const totalMs = turnTimer.timeoutSec * 1000
  const serverNow = now + (clockOffset || 0)
  const remainingMs = Math.max(0, Math.min(totalMs, turnTimer.deadline - serverNow))
  return {
    remainingMs,
    ratio: remainingMs / totalMs,
    seconds: Math.ceil(remainingMs / 1000),
  }
}

// Màu vòng timer: xanh -> vàng (< 50%) -> đỏ (< 25%).
const getTurnTimerColor = (ratio) => {
  if (ratio < WARNING_RATIO) return '#ef4444'
  if (ratio < 0.5) return '#facc15'
  return '#22c55e'
}

module.exports = { getTurnRemaining, getTurnTimerColor, WARNING_RATIO }
