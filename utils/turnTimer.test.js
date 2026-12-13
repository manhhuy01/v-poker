const { getTurnRemaining, getTurnTimerColor } = require('./turnTimer')

describe('getTurnRemaining', () => {
  const turnTimer = { deadline: 20000, timeoutSec: 20 }

  test('không có timer -> null', () => {
    expect(getTurnRemaining({ turnTimer: undefined })).toBeNull()
    expect(getTurnRemaining({ turnTimer: { deadline: 1, timeoutSec: 0 } })).toBeNull()
  })

  test('tính theo deadline của server', () => {
    expect(getTurnRemaining({ turnTimer, now: 0 })).toEqual({ remainingMs: 20000, ratio: 1, seconds: 20 })
    expect(getTurnRemaining({ turnTimer, now: 15000 })).toEqual({ remainingMs: 5000, ratio: 0.25, seconds: 5 })
    expect(getTurnRemaining({ turnTimer, now: 19500 }).seconds).toBe(1)
  })

  test('bù lệch đồng hồ client/server', () => {
    // đồng hồ client chậm hơn server 5s
    expect(getTurnRemaining({ turnTimer, now: 10000, clockOffset: 5000 }).remainingMs).toBe(5000)
  })

  test('kẹp trong [0, tổng thời gian]', () => {
    expect(getTurnRemaining({ turnTimer, now: 30000 })).toEqual({ remainingMs: 0, ratio: 0, seconds: 0 })
    expect(getTurnRemaining({ turnTimer, now: -5000 }).ratio).toBe(1)
  })
})

describe('getTurnTimerColor', () => {
  test('đổi màu khi sắp hết giờ', () => {
    expect(getTurnTimerColor(0.9)).toBe('#22c55e')
    expect(getTurnTimerColor(0.4)).toBe('#facc15')
    expect(getTurnTimerColor(0.2)).toBe('#ef4444')
  })
})
