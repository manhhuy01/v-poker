const { normalizeData } = require('./normalizeGame')
const game1662 = require('../mocks/replay/game-1662.json')

// Ván 1662: server ghi `call amount` = tổng cược sau khi call (= currentBet),
// và ghi 0 khi call là hành động khép vòng cược.
describe('normalizeData - ván 1662 (call amount theo kiểu server)', () => {
  const { steps } = normalizeData(game1662)

  const posOf = (step, userName) =>
    Object.values(step.positions).find((p) => p.user?.userName === userName)

  const findStep = (label, from = 0) => {
    const idx = steps.findIndex((s, i) => i >= from && s.label === label)
    if (idx === -1) throw new Error(`Không tìm thấy bước "${label}"`)
    return idx
  }

  it('jemp (SB) call amount 2 → bet 2, chip 178 (không cộng dồn thành 3)', () => {
    const step = steps[findStep('jemp call')]
    expect(posOf(step, 'jemp').betBalance).toBe(2)
    expect(posOf(step, 'jemp').chips).toBe(178)
  })

  it('nhat (BB) check preflop → bet 2, chip 8', () => {
    const step = steps[findStep('nhat check')]
    expect(posOf(step, 'nhat').betBalance).toBe(2)
    expect(posOf(step, 'nhat').chips).toBe(8)
  })

  it('tuan call amount 0 ở turn (khép vòng) → vẫn bỏ đúng 2', () => {
    const turnIdx = findStep('Turn - 6h')
    const allInIdx = findStep('cuongvu all-in', turnIdx)
    const callIdx = findStep('tuan call', allInIdx)
    const before = posOf(steps[allInIdx], 'tuan')
    const after = posOf(steps[callIdx], 'tuan')
    expect(before.chips - after.chips).toBe(2)
    expect(after.betBalance).toBe(2)
    expect(after.chips).toBe(23)
  })

  it('cuongvu all-in ở turn → hết chip', () => {
    const step = steps[findStep('cuongvu all-in')]
    expect(posOf(step, 'cuongvu').chips).toBe(0)
    expect(posOf(step, 'cuongvu').isAllIn).toBe(true)
  })

  it('chip cuối của mọi người = startBalance - tổng đã bỏ', () => {
    const spent = {
      manhhuy01: 10, cuongvu: 6, daodaobao: 0, dealerfromhell2: 0,
      locnguyen: 2, viet: 0, tuan: 6, jemp: 2, nhat: 2,
    }
    const final = steps[steps.length - 1]
    expect(final.isFinal).toBe(true)
    Object.values(game1662.position).forEach(({ user }) => {
      const p = posOf(final, user.userName)
      expect({ user: user.userName, chips: p.chips })
        .toEqual({ user: user.userName, chips: user.startBalance - spent[user.userName] })
    })
  })

  it('chia vòng: pre-flop → flop → turn → river → showdown (cuongvu all-in vẫn còn trong ván)', () => {
    const streets = steps.filter((s) => /^(Flop|Turn|River) - /.test(s.label)).map((s) => s.label)
    expect(streets).toEqual(['Flop - Qh 6s 4d', 'Turn - 6h', 'River - 7c'])
    expect(steps[findStep('nhat check')].round).toBe('pre-flop')
    expect(steps[findStep('manhhuy01 bet')].round).toBe('flop')
    expect(steps[findStep('cuongvu all-in')].round).toBe('turn')
    const last = steps[steps.length - 1]
    expect(steps[steps.length - 2].label).toBe('tuan fold')
    expect(steps[steps.length - 2].round).toBe('river')
    expect(last.label).toBe('Showdown')
    expect(last.round).toBe('showdown')
  })

  it('tổng pot cuối = tổng chip đã bỏ = winBalance của người thắng', () => {
    const final = steps[steps.length - 1]
    expect(final.pot[0].balance).toBe(28)
    expect(posOf(final, 'manhhuy01').winBalance).toBe(28)
  })
})
