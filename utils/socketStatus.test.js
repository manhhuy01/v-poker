const { onDisconnectAction, AUTH_FAILED, RECONNECTING, IGNORE } = require('./socketStatus')

describe('onDisconnectAction', () => {
  test('server chủ động ngắt (token sai) -> về đăng nhập', () => {
    expect(onDisconnectAction('io server disconnect')).toBe(AUTH_FAILED)
  })

  test('rớt mạng / server restart -> chờ socket.io tự kết nối lại, không reload', () => {
    ;['transport close', 'ping timeout', 'transport error', 'parse error'].forEach((reason) => {
      expect(onDisconnectAction(reason)).toBe(RECONNECTING)
    })
  })

  test('client tự ngắt -> bỏ qua', () => {
    expect(onDisconnectAction('io client disconnect')).toBe(IGNORE)
  })
})
