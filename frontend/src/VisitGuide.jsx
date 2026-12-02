import { useEffect, useState } from 'react'
import { request } from './api'
import { defaultScenes } from './HomeImages'

export const facilities = [
  { id: 'parking', name: '주차장', x: 35, y: 77, color: '#913d36', detail: '시설 진입로 쪽에 있는 주차 구역입니다. 주차 후 카페와 별빛동굴 방향으로 이동할 수 있습니다.' },
  { id: 'cafe', name: '카페', x: 72, y: 53, color: '#3b654b', detail: '별빛동굴 오른쪽에 있는 휴식 공간입니다.' },
  { id: 'media-art', name: '별빛동굴 미디어아트', x: 37, y: 51, color: '#4c4779', detail: '빛과 영상, 소리가 만드는 실내 전시입니다.', scene: 0 },
  { id: 'snow-sled', name: '사계절 썰매장', x: 44, y: 23, color: '#206488', detail: '별빛동굴 위쪽에 있는 야외 썰매 체험 공간입니다.', scene: 1 },
  { id: 'barbecue', name: '바비큐장', x: 78, y: 29, color: '#975024', detail: '썰매장 오른쪽에 있는 바비큐 공간입니다.' },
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
      <p className="guide-hint">지도 번호나 시설 이름을 누르면 상세 안내를 볼 수 있어요.</p>
      <div className="facility-map-board">
        <div className="facility-map">
          <img className="map-drawing" src="/art/facility-map.webp" alt="" width="1536" height="1024" loading="lazy" />
          {facilities.map(({ id, name, x, y, color }, index) => (
            <a className="map-pin" key={id} href={'#' + id} aria-label={name}
              style={{ left: x + '%', top: y + '%', '--pin': color }}>
              {index + 1}
            </a>
          ))}
        </div>
        <nav className="facility-map-key" aria-label="지도 시설 목록">
          <h3>시설 목록</h3>
          <ol>
            {facilities.map(({ id, name, color }, index) => (
              <li key={id}>
                <a href={'#' + id}>
                  <span className="map-key-number" style={{ '--pin': color }} aria-hidden="true">{index + 1}</span>
                  {name}
                </a>
              </li>
            ))}
          </ol>
        </nav>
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
