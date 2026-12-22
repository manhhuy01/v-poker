const { getBetRange, toBetPayload } = require('./betRange')

const range = (currentBet, betBalance, accBalance, smallBlind = 1) => getBetRange({ smallBlind, currentBet, betBalance, accBalance })
const labels = (r) => r.milestones.map((m) => `${m.label}=${m.value}`)

describe('getBetRange', () => {
  test('BB 2 bị raise lên 6: tối thiểu 6 (tổng cược), không phải 4', () => {
    const r = range(6, 2, 98)
    expect([r.min, r.max]).toEqual([6, 100])
    expect(labels(r)).toEqual(['MIN=6', '4x BB=8', '6x BB=12', '8x BB=16', '10x BB=20', 'ALL-IN=100'])
  })

  test('SB mới cược 1, chưa ai raise', () => {
    const r = range(2, 1, 99)
    expect([r.min, r.max]).toEqual([2, 100])
    expect(r.milestones[0]).toEqual({ label: '1x BB', value: 2 })
  })

  test('chưa ai cược ở flop: tối thiểu 1 BB', () => {
    expect(range(0, 0, 98).min).toBe(2)
  })

  test('bị raise lại', () => {
    expect(range(20, 6, 94)).toMatchObject({ min: 20, max: 100 })
  })

  test('currentBet lẻ do có người all-in: làm tròn lên bội số của small blind', () => {
    expect(range(37, 0, 500, 5).min).toBe(40)
  })

  test('không đủ hoặc vừa đủ mức tối thiểu: chỉ còn all-in', () => {
    expect(labels(range(40, 2, 15))).toEqual(['ALL-IN=17'])
    expect(labels(range(40, 2, 38))).toEqual(['ALL-IN=40'])
  })
})

describe('toBetPayload', () => {
  test('all-in hoặc nhập đúng toàn bộ chip -> all-in', () => {
    expect(toBetPayload('all-in', 17)).toBe('all-in')
    expect(toBetPayload('17', 17)).toBe('all-in')
  })

  test('số khác giữ nguyên để API kiểm tra', () => {
    expect(toBetPayload(' 12 ', 17)).toBe('12')
    expect(toBetPayload('', 0)).toBe('')
  })
})
