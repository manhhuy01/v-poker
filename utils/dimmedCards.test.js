const { getDimmedCards } = require('./dimmedCards')

const card = (data) => ({ data })
const FLOP = ['2s', '7d', 'Jh']
const TURN = { flop: FLOP, turn: '9c' }
const RIVER = { flop: FLOP, turn: '9c', river: '3d' }
const TURN_CARDS = [...FLOP, '9c']
const RIVER_CARDS = [...FLOP, '9c', '3d']

// five: 5 lá server trả; board: các lá trên bàn lúc server tính kết quả
const seat = (userName, cards, five, board, extra = {}) => ({
  user: { userName }, cards, isPlaying: true, isFold: false, winBalance: 0, showCard: false,
  ...(five ? { resultCard: { name: 'onePair', cards: five.map(card), analyticCards: [...board, ...cards].map(card) } } : {}),
  ...extra,
})
const hidden = (userName, extra = {}) => seat(userName, ['u', 'u'], null, [], extra)
const state = (table, position, me = 'a') => ({
  table: { start: true, preFlop: true, finish: false, isShowDown: false, ...table },
  position: { 1: {}, 2: {}, 3: {}, ...position },
  user: { userName: me },
})
const dimmed = (...args) => getDimmedCards(...args).sort()

const A_FIVE = ['Js', 'Jc', 'Jh', '9c', '7d']
const B_FIVE = ['9s', '9h', '9c', 'Jh', '7d']

describe('trong ván', () => {
  test('pre-flop và flop (chỉ có đúng 5 lá): không tối lá nào', () => {
    expect(dimmed(state({ flop: '' }, { 1: seat('a', ['Js', 'Jc'], ['Js', 'Jc'], []) }))).toEqual([])
    expect(dimmed(state({ flop: FLOP }, { 1: seat('a', ['Js', 'Jc'], ['Js', 'Jc', 'Jh', '7d', '2s'], FLOP) }))).toEqual([])
  })

  test('turn, river: tối các lá trên bàn ngoài 5 lá, không đụng bài úp', () => {
    expect(dimmed(state(TURN, { 1: seat('a', ['Js', 'Jc'], A_FIVE, TURN_CARDS), 2: hidden('b') }))).toEqual(['2s'])
    expect(dimmed(state(RIVER, { 1: seat('a', ['Js', 'Jc'], A_FIVE, RIVER_CARDS), 2: hidden('b') }))).toEqual(['2s', '3d'])
  })

  test('lá tay của mình không dùng tới cũng tối; 5 lá nằm hết trên bàn thì tối cả hai lá tay', () => {
    expect(dimmed(state(TURN, { 1: seat('a', ['Js', '4c'], ['Js', 'Jh', '9c', '7d', '4c'], TURN_CARDS) }))).toEqual(['2s'])
    expect(dimmed(state(TURN, { 1: seat('a', ['9s', '4c'], ['9s', '9c', 'Jh', '7d', '2s'], TURN_CARDS) }))).toEqual(['4c'])
    expect(dimmed(state(RIVER, { 1: seat('a', ['4c', '4h'], RIVER_CARDS, RIVER_CARDS) }))).toEqual(['4c', '4h'])
  })

  test('mậu thầu: server trả 7 lá, chỉ giữ sáng 5 lá cao nhất', () => {
    const all = ['Ac', 'Ks', 'Jh', '9c', '7d', '3d', '2s']
    expect(dimmed(state(RIVER, { 1: seat('a', ['Ac', 'Ks'], all, RIVER_CARDS) }))).toEqual(['2s', '3d'])
  })

  test.each([['turn', TURN, TURN_CARDS, ['2s']], ['river', RIVER, RIVER_CARDS, ['2s', '3d']]])(
    '%s: ẩn bài thì mọi lá bình thường kể cả lá trên bàn, hiện lại thì tối lại',
    (_, table, board, expected) => {
      const data = state(table, { 1: seat('a', ['Js', 'Jc'], A_FIVE, board), 2: hidden('b') })
      expect(dimmed(data, { isHiddenCard: false })).toEqual(expected)
      expect(dimmed(data, { isHiddenCard: true })).toEqual([])
      expect(dimmed(data, { isHiddenCard: false })).toEqual(expected)
    }
  )

  test('không bao giờ theo bài người khác; đã fold hoặc chỉ ngồi xem thì không tối', () => {
    const others = { 1: hidden('a'), 2: seat('b', ['9s', '9h'], B_FIVE, RIVER_CARDS) }
    expect(dimmed(state(RIVER, others))).toEqual([])
    expect(dimmed(state(RIVER, { 1: seat('a', ['Js', 'Jc'], A_FIVE, RIVER_CARDS, { isFold: true }) }))).toEqual([])
    const mine = { 1: seat('a', ['Js', 'Jc'], A_FIVE, RIVER_CARDS) }
    expect(dimmed(state(RIVER, mine, 'x'))).toEqual([])
    expect(dimmed({ ...state(RIVER, mine), user: {} })).toEqual([])
  })

  test('sang ván mới, rời bàn, hoặc chưa có state', () => {
    expect(dimmed(state({ start: false, flop: '' }, { 1: seat('a', [], null, []) }))).toEqual([])
    expect(dimmed(state(RIVER, {}))).toEqual([])
    expect(dimmed({})).toEqual([])
    expect(dimmed(undefined)).toEqual([])
  })
})

describe('showdown', () => {
  const showdown = { ...RIVER, finish: true, isShowDown: true }
  const twoPlayers = (a = {}, b = {}) => ({
    1: seat('a', ['Js', 'Jc'], A_FIVE, RIVER_CARDS, a),
    2: seat('b', ['9s', '9h'], B_FIVE, RIVER_CARDS, b),
  })

  test('ai cũng thấy giống nhau: tối mọi lá đã lật ngoài bài thắng, trừ người đã fold', () => {
    const position = { ...twoPlayers({ isBestHand: true }), 3: seat('c', ['Ac', 'Kd'], null, [], { isFold: true }) }
    ;['a', 'b', 'c', 'x'].forEach((me) => {
      expect(dimmed(state(showdown, position, me))).toEqual(['2s', '3d', '9h', '9s'])
    })
  })

  test('đang ẩn bài: vẫn tối theo bài thắng, trừ lá đang úp của mình', () => {
    const position = twoPlayers({ isBestHand: true })
    expect(dimmed(state(showdown, position, 'a'), { isHiddenCard: true })).toEqual(['2s', '3d', '9h', '9s'])
    expect(dimmed(state(showdown, position, 'b'), { isHiddenCard: true })).toEqual(['2s', '3d'])
  })

  test('chia pot: giữ sáng bài của mọi người có bài mạnh nhất', () => {
    const position = {
      1: seat('a', ['Ac', 'Ks'], ['Ac', 'Ks', 'Jh', '9c', '7d'], RIVER_CARDS, { isBestHand: true }),
      2: seat('b', ['Ah', 'Kh'], ['Ah', 'Kh', 'Jh', '9c', '7d'], RIVER_CARDS, { isBestHand: true }),
      3: seat('c', ['5c', '6c'], ['Jh', '9c', '7d', '6c', '5c'], RIVER_CARDS),
    }
    expect(dimmed(state(showdown, position))).toEqual(['2s', '3d', '5c', '6c'])
  })

  test('side pot / trả lại cược thừa: người có winBalance mà không phải bài mạnh nhất vẫn tối', () => {
    const position = twoPlayers({ isBestHand: true, winBalance: 30 }, { winBalance: 40 })
    expect(dimmed(state(showdown, position, 'b'))).toEqual(['2s', '3d', '9h', '9s'])
  })

  test('đang lật dần thì chưa tối; lật đủ mà chưa báo thắng thì theo bài của mình, ẩn bài thì không', () => {
    const noResult = seat('a', ['Js', 'Jc'], null, [], { winBalance: undefined })
    expect(dimmed(state({ ...TURN, finish: true, isShowDown: true }, { 1: noResult }))).toEqual([])
    const pending = state(showdown, twoPlayers({ winBalance: undefined }, { winBalance: undefined }))
    expect(dimmed(pending)).toEqual(['2s', '3d'])
    expect(dimmed(pending, { isHiddenCard: true })).toEqual([])
  })

  test('API cũ không có isBestHand: không đoán người thắng', () => {
    expect(dimmed(state(showdown, twoPlayers({ winBalance: 60 }, { winBalance: 15 })))).toEqual([])
  })
})

describe('thắng do mọi người fold', () => {
  const over = { ...TURN, finish: true, isShowDown: false }

  test('bài không lật: không tối, kể cả với người thắng', () => {
    expect(dimmed(state(over, { 1: seat('a', ['Js', 'Jc'], A_FIVE, TURN_CARDS, { winBalance: 9 }) }))).toEqual([])
  })

  test('người thắng tự lật bài: mọi người thấy; bấm "Chia Hết" thì kết quả đã cũ nên hết tối', () => {
    const position = { 1: seat('a', ['Js', 'Jc'], A_FIVE, TURN_CARDS, { showCard: true }) }
    expect(dimmed(state(over, position, 'x'))).toEqual(['2s'])
    expect(dimmed(state({ ...over, river: '3d' }, position, 'x'))).toEqual([])
  })
})
