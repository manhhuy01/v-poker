import { Area, AreaChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { compact, fmt, fmtDate } from '../../utils/recapCopy'

const monthTick = (d) => {
  const m = String(d).match(/^\d{4}-(\d{2})/)
  return m ? `T${Number(m[1])}` : d
}

export default function BalanceChart({ series }) {
  const data = series.map((p) => ({ date: p.date, balance: p.balance }))
  const last = data[data.length - 1].balance
  const color = last >= 0 ? '#6ee7b7' : '#fda4af'
  return (
    <div className="h-56 w-full rounded-2xl bg-black/20 p-2">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="recapBal" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.6} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="date" tickFormatter={monthTick} tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 10 }} axisLine={false} tickLine={false} minTickGap={24} />
          <YAxis tickFormatter={compact} tick={{ fill: 'rgba(255,255,255,0.6)', fontSize: 10 }} axisLine={false} tickLine={false} width={44} />
          <ReferenceLine y={0} stroke="rgba(255,255,255,0.35)" strokeDasharray="4 4" />
          <Tooltip
            contentStyle={{ background: '#0f172a', border: 'none', borderRadius: 12, color: '#fff' }}
            labelFormatter={fmtDate}
            formatter={(v) => [fmt(v), 'Số dư']}
          />
          <Area type="monotone" dataKey="balance" stroke={color} strokeWidth={2.5} fill="url(#recapBal)" isAnimationActive animationDuration={1200} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
