import io from 'socket.io-client';
import { DEADLINE_MS } from '../utils/actionSender'
let socket;
// true khi server báo nhận action qua socket trên kết nối hiện tại (server cũ không báo)
let actionReady = false;

const API = process.env.NEXT_PUBLIC_API

export const initiateSocket = ({ token }) => {
  // Vào thẳng WebSocket, bỏ bước HTTP long-polling rồi mới upgrade: trên 3G tiết kiệm
  // vài round-trip mỗi lần kết nối/kết nối lại.
  // Không tự gọi socket.connect() khi disconnect: socket.io-client đã tự reconnect
  // (có backoff); gọi thêm thì chồng lên cơ chế đó và bắt tay lại liên tục khi mạng chập chờn.
  socket = io(API, { query: { token }, transports: ['websocket'] })
  socket.on('actionReady', () => { actionReady = true })
  socket.on('disconnect', () => { actionReady = false })
  console.log(`connected socket...`);
}

export const subscribeToGetData = (cb) => {
  if (!socket) return (true);
  socket.on('data', data => {
    return cb(null, data);
  });
}

export const subscribeToGetNotification = (cb) => {
  if (!socket) return (true);
  socket.on('notification', data => {
    return cb(null, data);
  });
}


export const subscribeToGetMessage = (cb) => {
  if (!socket) return (true);
  socket.on('chat', cb);
}

export const unsubscribeFromMessage = (cb) => {
  if (!socket) return;
  socket.off('chat', cb);
}

export const sendMessage = ({ message, userName }) => {
  socket.emit('sendMessage', { userName, message })
}

export const sendCharm = ({ type, value }) => {
  if (!socket) return;
  socket.emit('sendCharm', type === 'dice' ? { type, value } : { type })
}

// Gửi action qua socket, onReply({ status, error }) khi có ack, onReply(null) khi mất ack
// (socket đứt, quá hạn). Trả false nếu không gửi được ngay; khi đó KHÔNG để socket.io giữ
// action trong sendBuffer rồi tự gửi muộn lúc kết nối lại.
export const emitPlayerAction = (payload, onReply) => {
  if (!socket?.connected || !actionReady) return false
  const buffered = socket.sendBuffer.length
  socket.timeout(DEADLINE_MS).emit('playerAction', payload, (err, reply) => onReply(err ? null : reply))
  if (socket.sendBuffer.length > buffered) {
    // connected nhưng ping đã quá hạn (vd máy vừa mở khoá màn hình): socket.io đưa vào buffer
    socket.sendBuffer.length = buffered
    return false
  }
  return true
}

// Bỏ kết nối hiện tại và kết nối lại để lấy state mới, dùng khi socket có vẻ đã chết mà
// chưa bị phát hiện (ping timeout mất tới ~45 giây).
export const reconnectSocket = () => {
  if (socket?.connected) socket.io.engine.close()
}

export const subscribeToCharm = (cb) => {
  if (!socket) return (true);
  socket.on('charm', cb);
}

// Không reload trang khi rớt: socket.io-client tự reconnect (có backoff), server gửi lại
// full state qua 'data' khi kết nối lại. cb nhận reason của socket.io.
export const subscribeToDisconnect = (cb) => {
  if (!socket) return (true);
  socket.on('disconnect', (reason) => cb(reason));
}

// Gọi mỗi lần kết nối (lần đầu và mỗi lần kết nối lại thành công).
export const subscribeToConnect = (cb) => {
  if (!socket) return (true);
  socket.on('connect', cb);
}

// Server báo token không hợp lệ (ngay sau đó server sẽ ngắt kết nối).
export const subscribeToAuthError = (cb) => {
  if (!socket) return (true);
  socket.on('auth_error', cb);
}
