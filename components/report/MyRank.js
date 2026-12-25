import { signed } from '../../utils/recapCopy'
import { buildMyRank } from '../../utils/myRank'

const MEDALS = { 1: '🥇', 2: '🥈', 3: '🥉' }
const PERIODS = { 7: '7 ngày qua', 30: '30 ngày qua', 365: '1 năm qua' }

const Card = ({ days, right, children }) => (
  <section className="bg-white rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-xl shadow-gray-200/50">
    <div className="flex justify-between items-start gap-4 mb-4">
      <div>
        <h3 className="text-sm font-black uppercase tracking-widest text-gray-400">Hạng của tôi</h3>
        <p className="text-[10px] text-gray-500 font-bold">Lợi nhuận cả kỳ, {PERIODS[days]}</p>
      </div>
      {right}
    </div>
    {children}
  </section>
)

// Dòng của mình cùng 2 người trên và 2 người dưới, càng xa càng mờ.
export default function MyRank({ rank, days, loading }) {
  if (loading) {
    return (
      <Card days={days}>
        <div className="space-y-1.5 animate-pulse" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-11 rounded-xl bg-gray-100" />)}
        </div>
      </Card>
    )
  }

  const board = buildMyRank(rank)
  if (!board) return null

  return (
    <Card
      days={days}
      right={(
        <p className="shrink-0 text-xl font-black text-gray-900 tabular-nums">
          Hạng {board.me.rank}<span className="text-sm text-gray-400"> / {board.totalPlayers}</span>
        </p>
      )}
    >
      <ol className="space-y-1.5">
        {board.rows.map((r) => (
          <li
            key={r.userName}
            aria-current={r.isMe ? 'true' : undefined}
            style={{ opacity: r.opacity }}
            className={`flex items-center gap-3 rounded-xl px-3 ${r.isMe
              ? 'py-3 text-base bg-indigo-50 ring-2 ring-inset ring-indigo-500/40'
              : 'py-2.5 text-sm bg-gray-50'
              }`}
          >
            <span className="w-8 shrink-0 text-center font-black tabular-nums text-gray-700">{MEDALS[r.rank] || r.rank}</span>
            <span className="flex-1 min-w-0 flex items-center gap-2">
              <span className="truncate font-bold text-gray-900">{r.userName}</span>
              {r.isMe && <span className="shrink-0 rounded-md bg-indigo-600 px-1.5 py-0.5 text-[10px] font-black text-white">Bạn</span>}
            </span>
            <span className={`shrink-0 text-xs font-bold text-gray-400 tabular-nums ${r.isMe ? '' : 'hidden sm:inline'}`}>{r.hands} ván</span>
            <span className={`shrink-0 sm:w-28 text-right font-black tabular-nums ${r.net >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>{signed(r.net)}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm font-bold text-gray-500">{board.hint}</p>
    </Card>
  )
}
