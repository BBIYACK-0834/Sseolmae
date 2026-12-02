import { defaultScenes, HomeHero } from './HomeImages'
import SiteHeader, { extraFacilities } from './SiteHeader'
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

const features = [
  ['media-art', '별빛동굴(미디어아트)', '빛과 영상, 소리가 만드는 실내 전시.'],
  ['snow-sled', '사계절 썰매장', '썰매를 타고 내려오는 야외 체험.'],
]
const homeAnchors = ['experiences', 'visit', 'directions', ...extraFacilities.map(([id]) => id)]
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

function App() {
  const [result, setResult] = useState(readPaymentReturn)
  const [route, setRoute] = useState(section)
  const [session, setSession] = useState(null)
  const [error, setError] = useState('')
  const [catalog, setCatalog] = useState([])
  const content = useRef(null)
  const category = features.find(([id]) => id === route)
  const home = route === 'home' || homeAnchors.includes(route)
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
    request('/experiences')
      .then(setCatalog)
      .catch(() => {})
    return () => {
      window.removeEventListener('session-expired', expire)
      window.removeEventListener('hashchange', sync)
    }
  }, [])
  useEffect(() => {
    if (homeAnchors.includes(route)) {
      document.getElementById(route)?.scrollIntoView()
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

  useEffect(() => {
    if (!home) return
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('entered')
        observer.unobserve(entry.target)
      }
    }, { threshold: 0.12 })
    content.current.querySelectorAll('[data-reveal]').forEach(node => observer.observe(node))
    return () => observer.disconnect()
  }, [home])

  async function logout() {
    try {
      await request('/logout', { method: 'POST', csrf: session.csrf })
      sessionStorage.removeItem('payment-return')
      location.replace('/#home')
      location.reload()
    } catch (e) {
      setError(e.message)
    }
  }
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
      <SiteHeader session={session} route={route} logout={logout} />
      <main id="content" tabIndex={-1} ref={content}>
        {(error ||
          new URLSearchParams(location.search).get('login') === 'failed') && (
          <p className="notice wrap" role="alert">
            {error ||
              '소셜 로그인을 완료하지 못했습니다. 다시 시도해 주세요.'}
          </p>
        )}
        {home ? (
          <>
            <HomeHero>
              <h1>빛 속을 걷고,<br />눈 위를 달리다.</h1>
              <a className="button frost" href="#booking">
                이용권 예매 <span aria-hidden="true">→</span>
              </a>
            </HomeHero>
            <div id="quick-links" className="quick wrap" data-reveal>
              {[
                ['booking', '이용권 예매'],
                ['experiences', '체험 둘러보기'],
                ['visit', '운영 안내'],
                ['mine', '내 예약 확인'],
              ].map(([key, name]) => (
                <a key={key} href={'#' + key}>
                  {name}
                  <span aria-hidden="true">↗</span>
                </a>
              ))}
            </div>
            <section id="experiences" className="wrap block">
              <h2 data-reveal>시설 둘러보기</h2>
              <div className="cards">
                {features.map(([id, fallback, desc], i) => {
                  const item = catalog.find((e) => e.id === id)
                  return (
                    <article className={'experience card-' + i} key={id} data-reveal>
                      <img className="scene" src={defaultScenes[i].src} alt="" loading="lazy" />
                      <div>
                        <h3>{fallback}</h3>
                        <p>{item?.description || desc}</p>
                        <a href={'#' + id}>{fallback} 자세히 보기 →</a>
                      </div>
                    </article>
                  )
                })}
              </div>
              <div className="facility-grid">
                {extraFacilities.map(([id, name]) => (
                  <article key={id} id={id} data-reveal>
                    <h3>{name}</h3>
                    <p>상세 이용 안내는 추후 공개됩니다.</p>
                  </article>
                ))}
              </div>
            </section>
            <section id="visit" className="wrap block">
              <h2 data-reveal>방문 전 확인</h2>
              <div className="info-grid">
                {[
                  [
                    '운영 일정',
                    '판매 중인 날짜와 회차는 예매 화면에서 확인하세요.',
                  ],
                  [
                    '이용 요금',
                    '이용권별 1인 요금과 결제 금액은 회차 선택 후 표시됩니다.',
                  ],
                  ['오시는 길', import.meta.env.VITE_VISIT_ADDRESS || '시설 주소와 주차 정보는 추후 안내합니다.'],
                ].map(([s, d]) => (
                  <article key={s} id={s === '오시는 길' ? 'directions' : undefined} data-reveal>
                    <h3>{s}</h3>
                    <p>{d}</p>
                  </article>
                ))}
              </div>
            </section>
          </>
        ) : category ? (
          <section className="wrap inside">
            <article className={'experience category-page card-' + features.indexOf(category)}>
              <img className="scene" src={defaultScenes[features.indexOf(category)].src} alt="" />
              <div><h1>{category[1]}</h1><p>{category[2]}</p>
                <a className="button" href={'#booking-' + category[0]}>{category[1]} 이용권 예매</a>
              </div>
            </article>
          </section>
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
              <ReservationForm key={route} session={session} initialType={route === 'booking-snow-sled' ? 'SNOW_SLED' : 'MEDIA_ART'} />
            )}
          </div>
        )}
      </main>
      <footer>
        <div className="wrap">
          <strong>설매 SEOLMAE</strong>
          <p>미디어아트 전시 · 눈썰매장</p>
          <a href="#visit">방문 안내 →</a>
        </div>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
