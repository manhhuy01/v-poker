const { fmt } = require('./recapCopy')

// Độ rõ của một dòng theo khoảng cách tới dòng của mình.
const FADE = { 0: 1, 1: 0.6, 2: 0.3 }

// rank: phần "rank" của API lịch sử. Trả null khi không có gì để hiện: API cũ, API tính lỗi, hoặc
// chưa có ván thắng/thua nào trong kỳ.
const buildMyRank = (rank) => {
  const rows = rank?.rows || []
  const myIndex = rows.findIndex((r) => r.isMe)
  if (myIndex < 0) return null
  const me = rows[myIndex]
  return {
    me,
    totalPlayers: rank.totalPlayers,
    rows: rows.map((r, i) => ({ ...r, opacity: FADE[Math.abs(i - myIndex)] ?? FADE[2] })),
    hint: hintOf({ rows, myIndex, me, totalPlayers: rank.totalPlayers }),
  }
}

const hintOf = ({ rows, myIndex, me, totalPlayers }) => {
  if (totalPlayers === 1) return 'Chưa có ai để so kè'
  const tied = rows.find((r) => !r.isMe && r.rank === me.rank)
  if (tied) return `Đang đồng hạng với ${tied.userName}`
  if (me.rank === 1) return 'Bạn đang dẫn đầu'
  const above = rows[myIndex - 1]
  return `Còn kém ${above.userName} ${fmt(above.net - me.net)} chip`
}

module.exports = { buildMyRank }
