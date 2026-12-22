// Khoảng tiền bet hợp lệ, tính theo TỔNG cược trong vòng, khớp với playerBet ở v-poker-api:
// không nhỏ hơn currentBet, không nhỏ hơn big blind, là bội số của small blind, và tối đa
// là chip còn lại + phần đã cược. Riêng all-in không cần theo mức tối thiểu và bội số.
const ALL_IN = 'all-in'
const BB_STEPS = [1, 2, 4, 6, 8, 10]

const getBetRange = ({ smallBlind, currentBet, betBalance, accBalance }) => {
  const sb = +smallBlind || 0
  const bb = sb * 2
  const max = (+accBalance || 0) + (+betBalance || 0)
  const lowest = Math.max(bb, +currentBet || 0)
  // currentBet có thể lẻ khi có người all-in, phải làm tròn lên bội số của small blind
  const min = sb ? Math.ceil(lowest / sb) * sb : lowest
  const allIn = { label: 'ALL-IN', value: max, isAllIn: true }
  // Không đủ chip cho mức tối thiểu (hoặc vừa đủ): chỉ còn all-in
  if (min >= max) return { min: max, max, milestones: [allIn] }

  const steps = BB_STEPS.map((n) => ({ label: `${n}x BB`, value: bb * n })).filter((m) => m.value >= min && m.value < max)
  if (steps[0]?.value !== min) steps.unshift({ label: 'MIN', value: min })
  return { min, max, milestones: [...steps, allIn] }
}

// Giá trị gửi lên API từ nội dung ô nhập: nhập đúng bằng toàn bộ chip cũng là all-in.
const toBetPayload = (input, max) => {
  const text = `${input}`.trim().toLowerCase()
  return text === ALL_IN || (text && +text === max) ? ALL_IN : text
}

module.exports = { getBetRange, toBetPayload, ALL_IN }
