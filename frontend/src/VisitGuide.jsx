import { useEffect, useState } from 'react'
import { request } from './api'
import { defaultScenes } from './HomeImages'

export const facilities = [
  { id: 'parking', name: '주차장', x: 21, y: 81, side: 'right', color: '#913d36', detail: '시설 진입로 쪽에 있는 주차 구역입니다. 주차 후 카페와 별빛동굴 방향으로 이동할 수 있습니다.' },
  { id: 'cafe', name: '카페', x: 23, y: 65, color: '#3b654b', detail: '주차장과 별빛동굴 사이에 있는 휴식 공간입니다.' },
  { id: 'media-art', name: '별빛동굴 미디어아트', x: 47, y: 59, side: 'right', color: '#4c4779', detail: '빛과 영상, 소리가 만드는 실내 전시입니다.', scene: 0 },
  { id: 'snow-sled', name: '사계절 썰매장', x: 70, y: 20, color: '#206488', detail: '별빛동굴을 지나 만나는 야외 썰매 체험 공간입니다.', scene: 1 },
  { id: 'barbecue', name: '바비큐장', x: 85, y: 39, color: '#975024', detail: '썰매장 오른쪽에 있는 바비큐 공간입니다.' },
]
const otherFacilities = [
  { id: 'petting-zoo', name: '어린이 동물원', detail: '위치와 상세 이용 정보는 추후 안내합니다.' },
  { id: 'bungalow', name: '방갈로', detail: '위치와 상세 이용 정보는 추후 안내합니다.' },
]
export const facilityPages = [...facilities, ...otherFacilities]
export const guideRoutes = ['experiences', 'directions', ...facilityPages.map(({ id }) => id)]
const guideTabs = [
  ['facility-map', '시설 안내도'],
  ['visit', '이용 안내'],
  ['fees', '이용 금액'],
]
export const homeGuideRoutes = guideTabs.map(([id]) => id)
const featuredFacilities = facilities.filter(({ scene }) => scene !== undefined)
const won = value => value.toLocaleString('ko-KR') + '원'

export function GuideTabs({ route }) {
  const activeTab = homeGuideRoutes.includes(route) ? route : route === 'directions' ? 'visit' : 'facility-map'

  function keepCurrentTab(event) {
    if (event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) event.preventDefault()
  }

  return (
    <nav className="guide-tabs" aria-label="시설 및 이용 안내 메뉴">
      {guideTabs.map(([id, label]) => (
        <a key={id} href={'#' + id} aria-current={id === activeTab ? 'page' : undefined}
          onClick={route === id || (route === 'home' && id === 'facility-map') ? keepCurrentTab : undefined}>{label}</a>
      ))}
    </nav>
  )
}

function GuideIntro({ id, title, description }) {
  return (
    <header className="guide-intro wrap">
      <h2 id={id} data-guide-heading tabIndex={-1}>{title}</h2>
      <p>{description}</p>
    </header>
  )
}

function FacilityShowcase() {
  const [index, setIndex] = useState(0)
  const facility = featuredFacilities[index]
  const advance = offset => setIndex(current => (current + offset + featuredFacilities.length) % featuredFacilities.length)

  return (
    <section className="facility-showcase" aria-label="설매 주요 시설">
      <div className="facility-showcase-intro" aria-live="polite" aria-atomic="true">
        <h1>{facility.name}</h1>
        <p>{facility.detail}</p>
      </div>
      <div className="facility-panorama">
        <img src={defaultScenes[facility.scene].src} alt="" loading="lazy" />
        <div className="facility-photo-controls" role="group" aria-label="시설 사진 이동">
          <button type="button" aria-label="이전 시설 사진" onClick={() => advance(-1)}>
            <span className="slide-chevron previous" aria-hidden="true" />
          </button>
          <a href={'#' + facility.id} aria-label={`${facility.name} 상세 보기`}>시설 상세 보기</a>
          <button type="button" aria-label="다음 시설 사진" onClick={() => advance(1)}>
            <span className="slide-chevron" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  )
}

export function FacilityMap() {
  return (
    <section id="guide-map" className="facility-map-section" aria-labelledby="map-title">
      <GuideIntro id="map-title" title="시설 안내도" description="지도에서 시설 이름을 누르면 상세 안내를 볼 수 있어요." />
      <div className="wrap facility-map">
        <img className="map-drawing" src="/art/facility-map.webp" alt="" width="1536" height="1024" loading="lazy" />
        {facilities.map(({ id, name, x, y, color, side }) => (
          <a className="map-pin" key={id} href={'#' + id} data-side={side}
            style={{ left: x + '%', top: y + '%', '--pin': color }}>
            {name}
          </a>
        ))}
      </div>
    </section>
  )
}

function DetailBackLink() {
  function goBack(event) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const navigation = window.navigation
    const previousEntry = navigation?.entries()[navigation.currentEntry.index - 1]
    if (!previousEntry?.url) return
    const previous = new URL(previousEntry.url)
    if (previous.origin !== window.location.origin || previous.pathname !== window.location.pathname) return
    event.preventDefault()
    window.history.back()
  }

  return (
    <a className="detail-back" href="#facility-map" aria-label="뒤로 가기" onClick={goBack}>
      <span className="slide-chevron previous" aria-hidden="true" />
    </a>
  )
}

export function OperatingGuide() {
  return (
    <section className="wrap guide-data" aria-labelledby="use-guide-heading">
      <div className="guide-data-title">
        <h2 id="use-guide-heading" data-guide-heading tabIndex={-1}>이용 안내</h2>
      </div>
      <table className="guide-table" aria-labelledby="use-guide-heading">
        <thead><tr><th scope="col">항목</th><th scope="col">안내</th></tr></thead>
        <tbody>
          <tr><th scope="row">운영 일정</th><td><a className="text-link" href="#booking">예매 가능 날짜 확인</a></td></tr>
          <tr><th scope="row">오시는 길</th><td><a className="text-link" href="#directions">위치 및 주차 안내</a></td></tr>
        </tbody>
      </table>
    </section>
  )
}

export function FeeGuide({ demo }) {
  const [prices, setPrices] = useState(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    request('/packages', { signal: controller.signal }).then(setPrices).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [])

  return (
    <section className="wrap guide-data" aria-labelledby="fee-guide-heading">
      <div className="guide-data-title">
        <h2 id="fee-guide-heading" data-guide-heading tabIndex={-1}>이용 금액</h2>
        {demo && <span>시연용 요금</span>}
      </div>
      <table className="guide-table" aria-labelledby="fee-guide-heading">
        <thead><tr><th scope="col">패키지</th><th scope="col">성인</th><th scope="col">어린이</th></tr></thead>
        <tbody>
          {prices?.map(offer => <tr key={offer.id}><th scope="row">{offer.name}</th><td>{won(offer.adultPrice)}</td><td>{won(offer.childPrice)}</td></tr>)}
          {!prices?.length && (
            <tr><td colSpan={3}>{failed ? '요금을 불러오지 못했습니다.' : prices ? '등록된 요금 없음' : '불러오는 중'}</td></tr>
          )}
        </tbody>
      </table>
    </section>
  )
}

export default function VisitGuide({ route }) {
  if (route === 'experiences') return <FacilityShowcase />
  const facility = facilityPages.find(item => item.id === route)

  return (
    <div className="wrap inside guide-content">
      {route === 'directions' ? (
        <article className="facility-detail">
          <h1>오시는 길</h1>
          <h2>위치 및 주차 안내</h2>
          <p>{import.meta.env.VITE_VISIT_ADDRESS || '정확한 주소와 진입로 정보는 추후 안내합니다.'}</p>
          <a className="text-link" href="#facility-map">시설 안내도에서 주차장 보기</a>
        </article>
      ) : facility && (
        <article className="facility-detail">
          <DetailBackLink />
          <h1>{facility.name}</h1>
          {facility.scene !== undefined && <img src={defaultScenes[facility.scene].src} alt="" />}
          <p>{facility.detail}</p>
          {facility.scene !== undefined && <a className="button" href={'#booking-' + facility.id}>이용권 예매</a>}
        </article>
      )}
    </div>
  )
}
