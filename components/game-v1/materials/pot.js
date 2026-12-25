import Card from './card'

const Pot = ({ balance }) => (
  <div className="flex items-center justify-center pl-2 pr-2 pb-1">
    <img className="w-4 h-4 md:w-8 md:h-8 max-w-none mr-1" src="/pot.svg" alt="chip" />
    <span className="font-bold text-white">{balance}</span>
  </div>
)

export default function pot({ cards, pot, start, dimmedCards = [] }) {
  const pots = (pot || []).filter((p) => !!p.balance)
  return (
    <div className="w-full md:w-1/2 flex flex-col items-center gap-2 md:gap-6">
      {pots.length > 0 && (
        <div className="flex justify-around w-3/4 flex-wrap">
          {pots.map((p, i) => <Pot key={i} balance={p.balance} />)}
        </div>
      )}
      {start && (
        <div className="flex flex-wrap justify-center w-full gap-y-2">
          <div className="flex">
            {[0, 1, 2].map((i) => <Card key={i} data={cards[i] || 'u'} isDimmed={dimmedCards.includes(cards[i])} />)}
          </div>
          <div className="flex">
            {[3, 4].map((i) => <Card key={i} data={cards[i] || 'u'} isDimmed={dimmedCards.includes(cards[i])} />)}
          </div>
        </div>
      )}
    </div>
  )
}
