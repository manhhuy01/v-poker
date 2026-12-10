// Recap 2026 — fetch + chuẩn hoá dữ liệu. Mọi thay đổi contract API sửa ở file này.
// Trang recap là public: dùng fetch thường, KHÔNG gửi token / cookie.
const API = process.env.NEXT_PUBLIC_API
export const RECAP_YEAR = 2026

export class RecapNotFound extends Error {}

const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d)
const numOrNull = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const obj = (v) => (v && typeof v === 'object' ? v : null)
// Rate có thể về 0..1 hoặc 0..100 — chuẩn hoá về 0..1
export const rate = (v) => {
  const n = numOrNull(v)
  if (n === null) return null
  return n > 1 ? n / 100 : n
}

async function getJson(path) {
  const res = await fetch(`${API}${path}`, { credentials: 'omit' })
  if (res.status === 404) throw new RecapNotFound(path)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const body = await res.json()
  // chấp nhận cả dạng { data: ... }
  return body && body.data !== undefined && !Array.isArray(body) ? body.data : body
}

async function loadMock(kind) {
  if (kind === 'user') return (await import('../mocks/recap/user.json')).default
  return (await import('../mocks/recap/table.json')).default
}

export function mapUserRecap(raw) {
  if (!raw) return null
  const hands = obj(raw.hands) || {}
  const style = obj(raw.style)
  const moneyEvent = (e) => (obj(e) && numOrNull(e.amount) !== null ? { amount: e.amount, pokerLogId: e.pokerLogId ?? null, date: e.date ?? null } : null)
  return {
    userName: raw.userName,
    window: obj(raw.window),
    hands: { played: num(hands.played), won: num(hands.won), lost: num(hands.lost), winRate: rate(hands.winRate) },
    activeDays: numOrNull(raw.activeDays),
    busiestMonth: obj(raw.busiestMonth),
    favoriteHour: numOrNull(raw.favoriteHour),
    net: numOrNull(raw.net),
    balanceSeries: Array.isArray(raw.balanceSeries) ? raw.balanceSeries.filter((p) => p && numOrNull(p.balance) !== null) : [],
    biggestWin: moneyEvent(raw.biggestWin),
    worstLoss: moneyEvent(raw.worstLoss),
    longestWinStreak: numOrNull(raw.longestWinStreak),
    longestLoseStreak: numOrNull(raw.longestLoseStreak),
    style: style ? {
      foldRate: rate(style.foldRate),
      raiseRate: rate(style.raiseRate),
      allInRate: rate(style.allInRate),
      showdownRate: rate(style.showdownRate),
    } : null,
    luckyHoleCards: obj(raw.luckyHoleCards) && Array.isArray(raw.luckyHoleCards.cards) && raw.luckyHoleCards.cards.length ? raw.luckyHoleCards : null,
    bestHand: obj(raw.bestHand) && raw.bestHand.name ? raw.bestHand : null,
    tableMate: obj(raw.tableMate) && raw.tableMate.userName ? raw.tableMate : null,
    nemesis: obj(raw.nemesis) && raw.nemesis.userName ? raw.nemesis : null,
    victim: obj(raw.victim) && raw.victim.userName ? raw.victim : null,
    rebuys: obj(raw.rebuys) ? { count: num(raw.rebuys.count), total: num(raw.rebuys.total) } : null,
    rank: obj(raw.rank) && numOrNull(raw.rank.byNet) !== null ? raw.rank : null,
  }
}

export function mapTableRecap(raw) {
  if (!raw) return null
  return {
    window: obj(raw.window),
    totalHands: numOrNull(raw.totalHands),
    totalPlayers: numOrNull(raw.totalPlayers),
    totalPotChips: numOrNull(raw.totalPotChips),
    biggestPot: obj(raw.biggestPot) && numOrNull(raw.biggestPot.amount) !== null ? raw.biggestPot : null,
    busiestDay: obj(raw.busiestDay) && raw.busiestDay.date ? raw.busiestDay : null,
    leaderboard: Array.isArray(raw.leaderboard) ? raw.leaderboard.filter((r) => r && r.userName) : [],
    awards: Array.isArray(raw.awards) ? raw.awards.filter((a) => a && a.key && a.userName) : [],
  }
}

// mock: false | true | '404'
export async function fetchUserRecap(userName, { mock } = {}) {
  if (mock) {
    if (mock === '404') throw new RecapNotFound(userName)
    const data = await loadMock('user')
    return mapUserRecap({ ...data, userName })
  }
  return mapUserRecap(await getJson(`/recap/${RECAP_YEAR}/user/${encodeURIComponent(userName)}`))
}

export async function fetchTableRecap({ mock } = {}) {
  if (mock) return mapTableRecap(await loadMock('table'))
  return mapTableRecap(await getJson(`/recap/${RECAP_YEAR}/table`))
}

export async function fetchRecapUsers({ mock } = {}) {
  if (mock) return (await loadMock('table')).leaderboard.map(({ userName }) => ({ userName }))
  const list = await getJson(`/recap/${RECAP_YEAR}/users`)
  return Array.isArray(list) ? list.filter((u) => u && u.userName) : []
}

// Đọc ?mock=1 / ?mock=404 từ router.query
export const mockFromQuery = (query) => {
  const m = query && query.mock
  if (!m || m === '0') return false
  return m === '404' ? '404' : true
}
