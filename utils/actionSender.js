// Gửi action của người chơi (FOLD/CHECK/CALL/BET/SHOW) và luôn kết thúc trong DEADLINE_MS.
// Tách khỏi React / socket.io / axios để test được.
//
// Mỗi lần bấm có một actionId và kèm turnId (lượt đang thấy trên màn hình). Server trả lại
// kết quả cũ nếu actionId đã xử lý, và từ chối nếu turnId không còn là lượt hiện tại. Nhờ đó
// khi mạng yếu, không rõ server đã nhận chưa, vẫn gửi lại an toàn:
//   socket -> SOCKET_WAIT_MS chưa có ack (hoặc socket đứt) -> gửi thêm qua REST
//          -> mỗi REST_WAIT_MS chưa có trả lời thì gửi thêm một REST nữa.
// Trả lời nào về trước thì dùng. Hết DEADLINE_MS thì báo lỗi để mở khoá nút.
const SOCKET_WAIT_MS = 2500
const REST_WAIT_MS = 5000
const RETRY_AFTER_ERROR_MS = 1000
const DEADLINE_MS = 12000

const NETWORK_ERROR = 'Mạng yếu, chưa nhận được phản hồi. Xem lại bàn rồi bấm lại nhé'

// Biến env lúc build: chỉ 'rest' mới tắt socket, mọi giá trị khác (kể cả không đặt) là socket.
const getActionTransport = (env) => (`${env || ''}`.trim().toLowerCase() === 'rest' ? 'rest' : 'socket')

// Lỗi cùng dạng với axios để nơi gọi xử lý chung err.response.data.error
const replyError = (status, error) => Object.assign(new Error(error || `status ${status}`), {
  response: { status, data: { error } },
})
const networkError = () => Object.assign(replyError(0, NETWORK_ERROR), { isNetworkError: true })

const createActionId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

// emitSocket(payload, onReply): gửi qua socket, trả false nếu không gửi được ngay (chưa kết
//   nối, server cũ...). onReply({ status, error }) khi có ack, onReply(null) khi mất ack.
// postRest(payload): Promise kiểu axios.
const createActionSender = ({ transport, emitSocket, postRest }) => (action) => new Promise((resolve, reject) => {
  const payload = { ...action, actionId: createActionId() }
  // Server cũ không có turnId và không nhận ra actionId trùng: chỉ gửi đúng một lần.
  const canResend = !!action.turnId
  let settled = false
  let restStarted = false
  let nextRest

  const settle = (fn, value) => {
    if (settled) return
    settled = true
    clearTimeout(nextRest)
    clearTimeout(deadline)
    fn(value)
  }
  const deadline = setTimeout(() => settle(reject, networkError()), DEADLINE_MS)

  const scheduleRest = (ms) => {
    clearTimeout(nextRest)
    if (!settled) nextRest = setTimeout(sendRest, ms)
  }
  const sendRest = () => {
    if (settled) return
    restStarted = true
    if (canResend) scheduleRest(REST_WAIT_MS)
    postRest(payload).then(
      () => settle(resolve),
      (err) => {
        const status = err?.response?.status
        // Server đã trả lời: kết quả cuối. 5xx không kèm lỗi của app là do proxy/đang restart.
        if (status && (status < 500 || err.response.data?.error)) return settle(reject, err)
        if (canResend) return scheduleRest(RETRY_AFTER_ERROR_MS)
        return settle(reject, networkError())
      }
    )
  }

  const onSocketReply = (reply) => {
    if (reply) return reply.status === 200 ? settle(resolve) : settle(reject, replyError(reply.status, reply.error))
    if (!restStarted) sendRest()
  }
  // canResend: mất ack thì phải gửi lại được, nên chỉ đi socket khi server nhận ra bản trùng.
  if (transport === 'socket' && canResend && emitSocket(payload, onSocketReply)) {
    if (!settled && !restStarted) scheduleRest(SOCKET_WAIT_MS)
  } else if (!restStarted) {
    sendRest()
  }
})

module.exports = {
  createActionSender, getActionTransport,
  SOCKET_WAIT_MS, REST_WAIT_MS, RETRY_AFTER_ERROR_MS, DEADLINE_MS, NETWORK_ERROR,
}
