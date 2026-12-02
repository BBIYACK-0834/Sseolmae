import { useEffect, useState } from 'react'
import { request } from './api'
import { defaultScenes } from './HomeImages'

export const facilities = [
  { id: 'parking', name: '주차장', x: 22, y: 16, color: '#b02e37', detail: '시설 진입로 쪽에 있는 주차 구역입니다. 주차 후 카페와 별빛동굴 방향으로 이동할 수 있습니다.' },
  { id: 'cafe', name: '카페', x: 37, y: 29, color: '#194eac', detail: '주차장과 별빛동굴 사이에 있는 휴식 공간입니다.' },
  { id: 'media-art', name: '별빛동굴 미디어아트', x: 49, y: 47, color: '#202a26', detail: '빛과 영상, 소리가 만드는 실내 전시입니다.', scene: 0 },
  { id: 'snow-sled', name: '사계절 썰매장', x: 65, y: 70, color: '#80d6ef', ink: '#102f3a', detail: '별빛동굴을 지나 만나는 야외 썰매 체험 공간입니다.', scene: 1 },
  { id: 'barbecue', name: '바비큐장', x: 80, y: 87, color: '#f7d459', ink: '#342600', detail: '썰매장 아래에 있는 바비큐 공간입니다.' },
]
const otherFacilities = [
  { id: 'petting-zoo', name: '어린이 동물원', detail: '위치와 상세 이용 정보는 추후 안내합니다.' },
  { id: 'bungalow', name: '방갈로', detail: '위치와 상세 이용 정보는 추후 안내합니다.' },
]
export const facilityPages = [...facilities, ...otherFacilities]
export const guideRoutes = ['experiences', 'facility-map', 'visit', 'directions', ...facilityPages.map(({ id }) => id)]
const featuredFacilities = facilities.filter(({ scene }) => scene !== undefined)
const won = value => value.toLocaleString('ko-KR') + '원'

function FacilityShowcase() {
  const [index, setIndex] = useState(0)
  const facility = featuredFacilities[index]
  const advance = offset => setIndex(current => (current + offset + featuredFacilities.length) % featuredFacilities.length)

  return (
    <section className="facility-showcase" aria-label="설매 주요 시설">
      <div className="facility-showcase-intro" aria-live="polite" aria-atomic="true">
        <h2>{facility.name}</h2>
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

function FacilityMap() {
  return (
    <section id="guide-map" className="wrap facility-map-section" aria-labelledby="map-title" tabIndex={-1}>
      <h2 id="map-title">시설 안내도</h2>
      <p className="guide-hint">지도의 시설을 선택하면 안내를 볼 수 있어요.</p>
      <div className="facility-map">
        <svg className="map-drawing" viewBox="0 0 700 660" aria-hidden="true">
          <defs>
            <pattern id="map-wood" width="53" height="57" patternUnits="userSpaceOnUse" patternTransform="rotate(-14)">
              <path d="M14 39v7m25-25v6" stroke="#425c3d" strokeWidth="2" />
              <path d="m14 14-10 25h20Zm25-9-7 16h15Z" fill="#658663" />
              <path d="m14 14 4 25h6Zm25-9 3 16h5Z" fill="#4e754f" />
            </pattern>
            <pattern id="map-field" width="11" height="11" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
              <path d="M1 0v11" stroke="#b6ba7f" strokeWidth="2" />
            </pattern>
          </defs>
          <rect width="700" height="660" fill="#e8edd3" />
          <path d="M700 0v493q-71-38-129-119t-34-147Q524 85 327 0ZM0 150q87 30 126 122t130 114q31 80-103 204L0 660Z" fill="#c3d5a6" />
          <path d="M700 0v493q-71-38-129-119t-34-147Q524 85 327 0ZM0 150q87 30 126 122t130 114q31 80-103 204L0 660Z" fill="url(#map-wood)" opacity=".87" />
          <path d="M0 50q99-22 175 8t111 125q57 91 52 128t88 115q95 48 125 129t149 16" fill="none" stroke="#aaa48c" strokeWidth="23" />
          <path d="M0 50q99-22 175 8t111 125q57 91 52 128t88 115q95 48 125 129t149 16" fill="none" stroke="#fcf1d3" strokeWidth="16" />
          <path d="M150 109 262 187Q307 229 344 310L455 472l107 99" fill="none" stroke="#fbefd2" strokeWidth="11" strokeDasharray="2 9" strokeLinecap="round" />
          <path d="M73 82 159 59l59 49-33 53-89-3Z" fill="#f1c9bf" stroke="#b02e37" strokeWidth="3" />
          <path d="m103 118 68-17m-61 31 70-15m-64 28 68-15" stroke="#a85c55" strokeWidth="3" transform="translate(0 4)" />
          <path d="m220 164 27-21 50 11 19 41-61 29-32-18Z" fill="#c4d9f1" stroke="#194eac" strokeWidth="3" />
          <path d="m246 151 22-9 20 17v24l-37 3Z" fill="#7eafd4" stroke="#365d82" strokeWidth="2" />
          <path d="M276 227q35-29 68 4l115 190-24 22-129-154Z" fill="#788e73" stroke="#18221a" strokeWidth="4" />
          <path d="M308 237q38 35 101 139" fill="none" stroke="#c3dba3" strokeWidth="9" strokeLinecap="round" />
          <path d="M311 260q18-35 41-9l13 34-42 10Z" fill="#384739" />
          <path d="m413 415 50-24 67 95-15 42-42-7Z" fill="#d8f1f5" stroke="#3296b7" strokeWidth="3" />
          <path d="M449 423q26 29 46 72m-34-78q30 32 48 74" fill="none" stroke="#65b8ce" strokeWidth="4" strokeLinecap="round" />
          <path d="m502 537 54-27 54 30 23 55-31 31-73-12Z" fill="#f5e6a0" stroke="#be9218" strokeWidth="3" />
          <path d="m557 561 20-21 20 21v25h-40Z" fill="#cf9f56" stroke="#91652d" strokeWidth="2" />
          <path d="m180 410 54-29 91 36-29 61-83-5Z M288 507l62-27 74 49-45 55-77-26Z" fill="url(#map-field)" />
          <path d="M46 200q72 54 79 170m433-244q55 50 52 115M29 521q41 68 95 67" fill="none" stroke="#a4ba88" strokeWidth="2" />
        </svg>
        {facilities.map(({ id, name, x, y, color, ink }) => (
          <a className="map-pin" key={id} href={'#' + id}
            style={{ left: x + '%', top: y + '%', '--pin': color, '--pin-ink': ink || '#fff' }}>
            {name}
          </a>
        ))}
      </div>
    </section>
  )
}

function OperatingGuide({ directions, demo }) {
  const [prices, setPrices] = useState([])
  useEffect(() => {
    const controller = new AbortController()
    request('/packages', { signal: controller.signal }).then(setPrices).catch(() => {})
    return () => controller.abort()
  }, [])

  return (
    <div className="operating-guide">
      <article>
        <h2>운영 시간</h2>
        <p>운영 시간은 확정 후 안내합니다. 예매 화면에서 운영 날짜와 회차를 확인할 수 있어요.</p>
        <a className="text-link" href="#booking">예매 가능한 날짜 보기 →</a>
      </article>
      <article>
        <h2>가격표</h2>
        <p>{demo ? '시연용 패키지별 1인 기준 요금' : '패키지별 1인 기준 요금'}</p>
        <table>
          <thead><tr><th scope="col">패키지</th><th scope="col">성인</th><th scope="col">어린이</th></tr></thead>
          <tbody>{prices.map(offer => <tr key={offer.id}><th scope="row">{offer.name}</th><td>{won(offer.adultPrice)}</td><td>{won(offer.childPrice)}</td></tr>)}
            {!prices.length && <tr><td colSpan={3}>현재 표시할 요금이 없습니다.</td></tr>}
          </tbody>
        </table>
      </article>
      <article id="guide-directions" tabIndex={directions ? -1 : undefined}>
        <h2>위치 및 주차 안내</h2>
        <p>{import.meta.env.VITE_VISIT_ADDRESS || '정확한 주소와 진입로 정보는 추후 안내합니다.'}</p>
        <a className="text-link" href="#parking">지도에서 주차장 위치 보기 →</a>
      </article>
    </div>
  )
}

export default function VisitGuide({ route, demo }) {
  const operating = route === 'visit' || route === 'directions'
  const facility = facilityPages.find(item => item.id === route)
  const overview = !operating && !facility
  return (
    <section id="guide" className="visit-guide" aria-label="시설 및 이용 안내" tabIndex={-1}>
      <div className="guide-panel">
        <div className="guide-panel-header">
          <nav className="guide-tabs" aria-label="하단 안내 메뉴">
            <a href="#experiences" aria-current={!operating ? 'page' : undefined}>시설 안내</a>
            <a href="#visit" aria-current={operating ? 'page' : undefined}>이용 안내</a>
          </nav>
        </div>
        <div key={facility?.id || (operating ? 'operating' : 'overview')} className={'guide-content' + (overview ? ' guide-overview' : '')}>
          {operating ? <OperatingGuide directions={route === 'directions'} demo={demo} /> : facility ? (
            <article className="facility-detail">
              <a className="text-link" href="#facility-map">← 시설 안내도로 돌아가기</a>
              <h2>{facility.name}</h2>
              {facility.scene !== undefined && <img src={defaultScenes[facility.scene].src} alt="" />}
              <p>{facility.detail}</p>
              {facility.scene !== undefined && <a className="button" href={'#booking-' + facility.id}>이용권 예매</a>}
            </article>
          ) : <><FacilityShowcase /><FacilityMap /></>}
        </div>
      </div>
    </section>
  )
}
