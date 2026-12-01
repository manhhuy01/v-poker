import io from 'socket.io-client';
let socket;

const API = process.env.NEXT_PUBLIC_API

export const initiateSocket = ({ token }) => {
  // Vào thẳng WebSocket, bỏ bước HTTP long-polling rồi mới upgrade: trên 3G tiết kiệm
  // vài round-trip mỗi lần kết nối/kết nối lại.
  // Không tự gọi socket.connect() khi disconnect: socket.io-client đã tự reconnect
  // (có backoff); gọi thêm thì chồng lên cơ chế đó và bắt tay lại liên tục khi mạng chập chờn.
  socket = io(API, { query: { token }, transports: ['websocket'] })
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

export const subscribeToCharm = (cb) => {
  if (!socket) return (true);
  socket.on('charm', cb);
}

export const subscribeToDisconnect = (cb) => {
  if (!socket) return (true);
  socket.on('disconnect', () => {
    return cb(null, true);
  });
}
