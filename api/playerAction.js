import { createActionSender, getActionTransport } from '../utils/actionSender'
import { postPlayerAction } from './poker'
import { emitPlayerAction } from './socket'

// NEXT_PUBLIC_ACTION_TRANSPORT=rest: gửi action qua REST như cũ. Không đặt: qua socket.
// Giá trị được nhúng lúc build: đổi env phải redeploy, và user phải tải lại trang.
export const playerAction = createActionSender({
  transport: getActionTransport(process.env.NEXT_PUBLIC_ACTION_TRANSPORT),
  emitSocket: emitPlayerAction,
  postRest: postPlayerAction,
})
