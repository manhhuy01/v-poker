import { useEffect, useMemo, useState } from 'react'
import Head from 'next/head'
import { useRouter } from 'next/router'
import { fetchTableRecap, mockFromQuery } from '../../api/recap'
import { buildTableSlides, hasTokenCookie } from '../../utils/recapCopy'
import { UserStory, Loading, ErrorScreen, withMock } from '../../components/recap/RecapScreens'

// Trang PUBLIC: recap cả bàn + danh sách người chơi.
export default function TableRecapPage() {
  const router = useRouter()
  const mock = mockFromQuery(router.query)
  const [state, setState] = useState({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  // chỉ người đã đăng nhập mới thấy link replay (trang replay cần token)
  const [loggedIn, setLoggedIn] = useState(false)
  useEffect(() => { setLoggedIn(hasTokenCookie(document.cookie)) }, [])

  useEffect(() => {
    if (!router.isReady) return
    let alive = true
    setState({ status: 'loading' })
    fetchTableRecap({ mock })
      .then((data) => alive && setState({ status: 'ok', data }))
      .catch(() => alive && setState({ status: 'error' }))
    return () => { alive = false }
  }, [router.isReady, mock, attempt])

  const hrefFor = (name) => withMock(`/recap/${encodeURIComponent(name)}`, mock)
  const slides = useMemo(() => (state.status === 'ok'
    ? buildTableSlides(state.data, { replayHref: loggedIn ? (id) => `/report/game/${id}?returnTo=${encodeURIComponent('/recap')}` : null })
    : []), [state, loggedIn])

  return (
    <>
      <Head>
        <title>Recap 2026 cả bàn · V-Poker</title>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#000000" />
        <meta property="og:title" content="V-Poker Recap 2026" />
        <meta property="og:description" content="Một năm poker nhìn lại: ai gánh, ai bị gánh? 🃏" />
      </Head>
      {state.status === 'loading' && <Loading />}
      {state.status === 'error' && <ErrorScreen onRetry={() => setAttempt((n) => n + 1)} />}
      {state.status === 'ok' && <UserStory slides={slides} data={state.data} hrefFor={hrefFor} />}
    </>
  )
}
