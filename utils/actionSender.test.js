const {
  createActionSender, getActionTransport,
  SOCKET_WAIT_MS, REST_WAIT_MS, RETRY_AFTER_ERROR_MS, DEADLINE_MS, NETWORK_ERROR,
} = require('./actionSender')

const CALL = { type: 'CALL', turnId: 't1' }

// Mỗi lần gửi socket/REST được giữ lại để test tự quyết khi nào trả lời.
const setup = ({ transport = 'socket', socketSends = true } = {}) => {
  const sockets = []
  const rests = []
  const send = createActionSender({
    transport,
    emitSocket: (payload, reply) => {
      if (!socketSends) return false
      sockets.push({ payload, reply })
      return true
    },
    postRest: (payload) => new Promise((resolve, reject) => rests.push({ payload, resolve, reject })),
  })
  const start = (action = CALL) => {
    const out = {}
    send(action).then(() => { out.ok = true }, (err) => { out.error = err?.response?.data?.error ?? err; out.err = err })
    return out
  }
  return { sockets, rests, start }
}
const wait = (ms = 0) => jest.advanceTimersByTimeAsync(ms)

beforeEach(() => jest.useFakeTimers())
afterEach(() => {
  expect(jest.getTimerCount()).toBe(0) // không để timer nào chạy tiếp sau khi đã có kết quả
  jest.useRealTimers()
})

test('biến env: mặc định socket, chỉ "rest" mới về REST', () => {
  ;[undefined, '', 'socket', 'abc'].forEach((v) => expect(getActionTransport(v)).toBe('socket'))
  ;['rest', 'REST', ' rest '].forEach((v) => expect(getActionTransport(v)).toBe('rest'))
})

describe('chế độ socket', () => {
  test('có ack: xong, không gọi REST', async () => {
    const t = setup()
    const out = t.start()
    t.sockets[0].reply({ status: 200 })
    await wait()
    expect(out.ok).toBe(true)
    expect(t.rests).toHaveLength(0)
    expect(t.sockets[0].payload).toMatchObject({ ...CALL, actionId: expect.any(String) })
  })

  test('server báo lỗi: trả đúng thông báo, không gửi lại', async () => {
    const t = setup()
    const out = t.start()
    t.sockets[0].reply({ status: 400, error: 'Chưa tới lượt' })
    await wait()
    expect(out.error).toBe('Chưa tới lượt')
    expect(t.rests).toHaveLength(0)
  })

  test('không có ack: gửi thêm qua REST với cùng actionId, bên nào về trước thì dùng', async () => {
    const t = setup()
    const out = t.start()
    await wait(SOCKET_WAIT_MS - 1)
    expect(t.rests).toHaveLength(0)
    await wait(1)
    expect(t.rests).toHaveLength(1)
    expect(t.rests[0].payload).toEqual(t.sockets[0].payload)
    t.sockets[0].reply({ status: 200 })
    await wait()
    expect(out.ok).toBe(true)
  })

  test('socket đứt giữa chừng: chuyển REST ngay, không chờ, và chỉ một lần', async () => {
    const t = setup()
    const out = t.start()
    t.sockets[0].reply(null)
    expect(t.rests).toHaveLength(1)
    t.sockets[0].reply(null)
    expect(t.rests).toHaveLength(1)
    t.rests[0].resolve()
    await wait()
    expect(out.ok).toBe(true)
  })

  test('đang reconnect hoặc server cũ: đi thẳng REST', async () => {
    const t = setup({ socketSends: false })
    const out = t.start()
    expect(t.rests).toHaveLength(1)
    t.rests[0].resolve()
    await wait()
    expect(out.ok).toBe(true)
  })

  test('server cũ không có turnId: một REST duy nhất, không gửi lại vì server không chống trùng', async () => {
    const t = setup()
    const out = t.start({ type: 'CALL' })
    expect(t.sockets).toHaveLength(0)
    await wait(REST_WAIT_MS)
    expect(t.rests).toHaveLength(1)
    t.rests[0].reject(new Error('Network Error'))
    await wait(RETRY_AFTER_ERROR_MS)
    expect(t.rests).toHaveLength(1)
    expect(out.error).toBe(NETWORK_ERROR)
  })
})

describe('chế độ REST', () => {
  test('không đụng tới socket', async () => {
    const t = setup({ transport: 'rest' })
    const out = t.start()
    expect(t.sockets).toHaveLength(0)
    t.rests[0].resolve()
    await wait()
    expect(out.ok).toBe(true)
  })

  test('lỗi mạng hoặc 502 của proxy: gửi lại cùng actionId', async () => {
    const t = setup({ transport: 'rest' })
    const out = t.start()
    t.rests[0].reject(new Error('Network Error'))
    await wait(RETRY_AFTER_ERROR_MS)
    t.rests[1].reject({ response: { status: 502, data: '<html>' } })
    await wait(RETRY_AFTER_ERROR_MS)
    expect(t.rests).toHaveLength(3)
    expect(new Set(t.rests.map((r) => r.payload.actionId)).size).toBe(1)
    t.rests[2].resolve()
    await wait()
    expect(out.ok).toBe(true)
  })

  test('server đã trả lỗi (4xx/500 của app): kết quả cuối, không gửi lại', async () => {
    for (const status of [400, 401, 500]) {
      const t = setup({ transport: 'rest' })
      const out = t.start()
      const err = { response: { status, data: { error: 'lỗi' } } }
      t.rests[0].reject(err)
      await wait()
      expect(out.err).toBe(err)
      expect(t.rests).toHaveLength(1)
    }
  })
})

test.each(['socket', 'rest'])('%s: mất mạng hẳn vẫn kết thúc đúng hạn để mở khoá nút', async (transport) => {
  const t = setup({ transport })
  const out = t.start()
  await wait(DEADLINE_MS - 1)
  expect(out).toEqual({})
  await wait(1)
  expect(out.error).toBe(NETWORK_ERROR)
  expect(out.err.isNetworkError).toBe(true)
  const sent = t.rests.length
  await wait(DEADLINE_MS)
  expect(t.rests).toHaveLength(sent) // hết hạn thì thôi gửi
})

test('mỗi lần bấm một actionId khác nhau', () => {
  const t = setup()
  t.start(); t.start()
  expect(t.sockets[0].payload.actionId).not.toBe(t.sockets[1].payload.actionId)
  t.sockets.forEach((s) => s.reply({ status: 200 }))
})
