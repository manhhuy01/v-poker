const { getCallAmount } = require('./callAmount')

describe('getCallAmount', () => {
  test('chưa cược gì trong vòng -> bỏ đủ currentBet', () => {
    expect(getCallAmount({ currentBet: 10, betBalance: 0, accBalance: 100 })).toEqual({ amount: 10, isAllIn: false })
  })

  test('đã cược một phần (blind) -> chỉ bù phần còn thiếu', () => {
    expect(getCallAmount({ currentBet: 6, betBalance: 2, accBalance: 98 })).toEqual({ amount: 4, isAllIn: false })
  })

  test('có người raise tiếp -> số tiền tăng theo currentBet', () => {
    expect(getCallAmount({ currentBet: 20, betBalance: 6, accBalance: 94 })).toEqual({ amount: 14, isAllIn: false })
  })

  test('không đủ chip -> bỏ hết phần còn lại', () => {
    expect(getCallAmount({ currentBet: 40, betBalance: 2, accBalance: 15 })).toEqual({ amount: 15, isAllIn: true })
  })

  test('vừa đủ chip -> cũng là all-in', () => {
    expect(getCallAmount({ currentBet: 40, betBalance: 2, accBalance: 38 })).toEqual({ amount: 38, isAllIn: true })
  })

  test('không cần bỏ thêm -> 0', () => {
    expect(getCallAmount({ currentBet: 2, betBalance: 2, accBalance: 98 })).toEqual({ amount: 0, isAllIn: false })
  })

  test('chưa có dữ liệu bàn -> 0', () => {
    expect(getCallAmount({})).toEqual({ amount: 0, isAllIn: false })
  })
})
