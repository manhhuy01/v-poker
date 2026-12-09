const { isSoundEnabled, setSoundEnabled, SOUND_STORAGE_KEY } = require('./sound')

describe('sound setting', () => {
  let store
  beforeEach(() => {
    store = {}
    global.window = {
      localStorage: {
        getItem: (k) => (k in store ? store[k] : null),
        setItem: (k, v) => { store[k] = String(v) },
      },
      dispatchEvent: jest.fn(),
    }
    global.CustomEvent = class { constructor(type, init) { this.type = type; this.detail = init?.detail } }
  })
  afterEach(() => { delete global.window })

  test('mặc định bật', () => expect(isSoundEnabled()).toBe(true))

  test('tắt/bật được và lưu localStorage', () => {
    setSoundEnabled(false)
    expect(store[SOUND_STORAGE_KEY]).toBe('false')
    expect(isSoundEnabled()).toBe(false)
    setSoundEnabled(true)
    expect(isSoundEnabled()).toBe(true)
  })

  test('localStorage lỗi thì vẫn coi như bật, không throw', () => {
    window.localStorage.getItem = () => { throw new Error('blocked') }
    window.localStorage.setItem = () => { throw new Error('blocked') }
    expect(isSoundEnabled()).toBe(true)
    expect(() => setSoundEnabled(false)).not.toThrow()
  })

  test('SSR (không có window) thì bật', () => {
    delete global.window
    expect(isSoundEnabled()).toBe(true)
  })
})
