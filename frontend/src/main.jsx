import { defaultScenes, HomeHero } from './HomeImages'
import SiteHeader from './SiteHeader'
import VisitGuide, { guideRoutes } from './VisitGuide'
import Staff from './Staff'
import Login from './Login'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState } from 'react'
import { request } from './api'
import ReservationForm, {
  MyBookings,
  PaymentReturn,
} from './ReservationForm'
import './styles.css'

const section = () => location.hash.slice(1) || 'home'

function readPaymentReturn() {
  if (location.pathname.startsWith('/payment/')) {
    const query = new URLSearchParams(location.search)
    const result = {
      failed: location.pathname.endsWith('/fail'),
      approval: {
        orderId: query.get('orderId'),
        paymentKey: query.get('paymentKey'),
        amount: Number(query.get('amount')),
      },
    }
    sessionStorage.setItem('payment-return', JSON.stringify(result))
    history.replaceState(null, '', '/#result')
    return result
  }
  const saved = sessionStorage.getItem('payment-return')
  try { return saved ? JSON.parse(saved) : null }
  catch { sessionStorage.removeItem('payment-return'); return null }
}

function ExperienceHighlights() {
  return (
    <section className="wrap experience-highlights" aria-labelledby="experiences-heading">
      <h2 id="experiences-heading">설매에서 즐기는 하루</h2>
      <div className="experience-gallery">
        <a className="experience-feature" href="#media-art">
          <img src={defaultScenes[0].src} alt="" loading="lazy" />
          <div>
            <h3>별빛동굴 미디어아트</h3>
            <span>시설 안내 보기</span>
          </div>
        </a>
        <a className="experience-feature" href="#snow-sled">
          <img src={defaultScenes[1].src} alt="" loading="lazy" />
          <div>
            <h3>사계절 썰매장</h3>
            <span>시설 안내 보기</span>
          </div>
        </a>
      </div>
    </section>
  )
}

function App() {
  const [result, setResult] = useState(readPaymentReturn)
  const [route, setRoute] = useState(section)
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const content = useRef(null)
  const home = route === 'home' || guideRoutes.includes(route)
  useEffect(() => {
    const sync = () => setRoute(section())
    const expire = () => {
      location.replace('/#login')
      location.reload()
    }
    window.addEventListener('session-expired', expire)
    window.addEventListener('hashchange', sync)
    request('/session')
      .then(setSession)
      .catch((e) => setError(e.message))
    return () => {
      window.removeEventListener('session-expired', expire)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  useEffect(() => {
    if (guideRoutes.includes(route)) {
      const target = document.getElementById(route === 'directions' ? 'guide-directions' : 'guide')
      if (!target?.contains(document.activeElement)) target?.focus({ preventScroll: true })
      target?.scrollIntoView()
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }, [route])

  useEffect(() => {
    if (home || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const transition = content.current?.animate([{ opacity: 0 }, { opacity: 1 }], {
      duration: 220,
      easing: 'ease-out',
    })
    return () => transition?.cancel()
  }, [home, route])

  async function logout() {
    try {
      await request('/logout', { method: 'POST', csrf: session.csrf })
      sessionStorage.removeItem('payment-return')
      sessionStorage.removeItem('booking-draft')
      location.replace('/#home')
      location.reload()
    } catch (e) {
      setError(e.message)
    }
  }
  const loginFailed = new URLSearchParams(location.search).get('login') === 'failed'

  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('content')?.focus()
        }}
      >
        본문 바로가기
      </a>
      <SiteHeader session={session} route={route} logout={logout} overHero={home && !error && !loginFailed} />
      <main id="content" tabIndex={-1} ref={content}>
        {(error || loginFailed) && (
          <p className="notice wrap" role="alert">
            {error ||
              '소셜 로그인을 완료하지 못했습니다. 다시 시도해 주세요.'}
          </p>
        )}
        {home ? (
          <>
            <HomeHero>
              <a className="button frost" href="#booking">이용권 예매</a>
            </HomeHero>
            <VisitGuide route={route} demo={session?.demoCheckout} />
            <ExperienceHighlights />
          </>
        ) : (
          <div className="wrap inside">
            {!session ? (
              <p role="status">
                {error
                  ? '서버 연결을 확인해 주세요.'
                  : '이용 정보를 불러오는 중입니다.'}
              </p>
            ) : result && (route === 'result' || route === 'booking') ? (
              <PaymentReturn
                session={session}
                result={result}
                finish={() => {
                  sessionStorage.removeItem('payment-return')
                  setResult(null)
                  location.hash = 'mine'
                }}
              />
            ) : route === 'staff' ? (
              session.staff ? <Staff session={session}/> : <p>운영자 권한이 필요합니다.</p>
            ) : route === 'mine' ? (
              <MyBookings session={session} />
            ) : ['login','signup','login-after-signup'].includes(route) ? (
              session.userId ? (
                <MyBookings session={session} />
              ) : (
                <Login key={route} session={session} signup={route === 'signup'} />
              )
            ) : (
              <ReservationForm key={route} session={session} initialType={route === 'booking-snow-sled' ? 'SNOW_SLED' : route === 'booking-media-art' ? 'MEDIA_ART' : null} />
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap footer-inner">
          <div>
            <strong>설매 <span lang="en">SEOLMAE</span></strong>
            <p>미디어아트 전시 · 눈썰매장</p>
          </div>
          <nav aria-label="푸터 메뉴">
            <a href="#experiences">시설 안내</a>
            <a href="#visit">이용 안내</a>
            <a href="#booking">이용권 예매</a>
          </nav>
        </div>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
