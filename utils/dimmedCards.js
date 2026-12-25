// Chọn các lá cần làm tối: lá đang ngửa nằm ngoài 5 lá của bài hiện tại (trong ván) hoặc của
// bài thắng (showdown). Không tự xếp hạng bài: 5 lá lấy nguyên từ resultCard của server, bài
// thắng lấy từ cờ isBestHand (server cũ không có cờ này thì showdown không làm tối).

const getBoard = (table) => [
  ...(Array.isArray(table?.flop) ? table.flop : []),
  table?.turn,
  table?.river,
].filter(Boolean)

// 5 lá tạo thành bài của một ghế, [] nếu không có hoặc không chắc đúng.
const getBestFive = (position, board) => {
  const { cards = [], resultCard } = position || {}
  if (board.length < 3 || !resultCard) return []
  // Kết quả phải được tính trên đúng các lá đang thấy. "Chia Hết" lật thêm bài nhưng server
  // không tính lại kết quả, khi đó 5 lá đã cũ nên bỏ qua.
  const visible = [...board, ...cards]
  const analyzed = (resultCard.analyticCards || []).map((c) => c?.data)
  if (analyzed.length !== visible.length || !visible.every((c) => analyzed.includes(c))) return []
  // Mậu thầu: server trả cả 5-7 lá, xếp từ cao xuống và chỉ so 5 lá đầu.
  const five = (resultCard.cards || []).slice(0, 5).map((c) => c?.data)
  return five.length === 5 && five.every((c) => visible.includes(c)) ? five : []
}

// Trả mảng các lá cần làm tối (mỗi lá chỉ có một trong bộ bài nên không cần kèm vị trí).
// isHiddenCard: người chơi đang ẩn bài. Trong ván thì không làm tối lá nào, kể cả lá trên bàn,
// để người khác nhìn vào màn hình không đoán được bài.
const getDimmedCards = (data, { isHiddenCard = false } = {}) => {
  const { table, position } = data || {}
  const board = getBoard(table)
  // Bài của người đã fold giữ nguyên.
  const seats = Object.keys(position || {}).filter((p) => position[p]?.user && !position[p].isFold)
  const userName = data?.user?.userName
  const isMine = (p) => !!userName && position[p].user.userName === userName

  let bestSeats = [] // ghế có 5 lá giữ sáng
  let dimSeats = [] // ghế có lá tay được xét làm tối
  if (table?.finish && !table.isShowDown) {
    // Mọi người fold: chỉ khi người thắng tự lật bài (nút Show).
    bestSeats = seats.filter((p) => position[p].showCard)
    dimSeats = bestSeats
  } else if (table?.finish) {
    bestSeats = seats.filter((p) => position[p].isBestHand)
    dimSeats = seats
  }
  // Trong ván, hoặc vừa lật bài mà server chưa báo ai thắng (chưa có winBalance): theo bài của mình.
  const isResultPending = table?.isShowDown && !bestSeats.length
  if (!isHiddenCard && (!table?.finish || isResultPending)) {
    bestSeats = seats.filter((p) => isMine(p) && (!table?.finish || position[p].winBalance === undefined))
    dimSeats = bestSeats
  }

  const best = bestSeats.flatMap((p) => getBestFive(position[p], board))
  if (!best.length) return []
  const faceUp = [
    ...board,
    // Đang ẩn bài thì lá của mình vẫn úp, không làm tối.
    ...dimSeats.filter((p) => !(isHiddenCard && isMine(p))).flatMap((p) => position[p].cards || []),
  ]
  return faceUp.filter((c) => c !== 'u' && !best.includes(c))
}

module.exports = { getDimmedCards }
