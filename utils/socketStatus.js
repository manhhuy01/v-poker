// Quyết định làm gì khi socket rớt (tách riêng để test được, không phụ thuộc React).
//
// - 'io server disconnect': server chủ động ngắt. Server chỉ làm vậy khi token sai
//   (kèm event 'auth_error'), và socket.io-client sẽ KHÔNG tự reconnect trong trường
//   hợp này -> về trang đăng nhập.
// - Mọi lý do khác ('transport close', 'ping timeout', 'transport error', server
//   restart...): socket.io-client tự reconnect (có backoff); chỉ hiện "Đang kết nối lại…".
//   Khi kết nối lại, server chạy lại handler 'connection' và gửi full state qua 'data'.
// - 'io client disconnect': chính client gọi socket.disconnect() -> không làm gì.
const AUTH_FAILED = 'auth-failed'
const RECONNECTING = 'reconnecting'
const IGNORE = 'ignore'

const onDisconnectAction = (reason) => {
  if (reason === 'io server disconnect') return AUTH_FAILED
  if (reason === 'io client disconnect') return IGNORE
  return RECONNECTING
}

module.exports = { onDisconnectAction, AUTH_FAILED, RECONNECTING, IGNORE }
