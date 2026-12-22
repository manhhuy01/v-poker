// Số chip bị trừ khi bấm Call. Khớp với playerCall ở v-poker-api: bù từ số đã cược trong
// vòng (vd blind) lên table.currentBet, không đủ chip thì bỏ hết phần còn lại (all-in).
const getCallAmount = ({ currentBet, betBalance, accBalance }) => {
  const toCall = Math.max(0, (+currentBet || 0) - (+betBalance || 0))
  const balance = +accBalance || 0
  return {
    amount: Math.min(toCall, balance),
    isAllIn: toCall > 0 && balance <= toCall,
  }
}

module.exports = { getCallAmount }
