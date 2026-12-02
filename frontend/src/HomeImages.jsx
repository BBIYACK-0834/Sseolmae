import { useEffect, useRef, useState } from 'react'
import { request } from './api'

export const defaultScenes = [
  { src: '/art/starlight-cave.webp', title: '별빛동굴' },
  { src: '/art/sledding.webp', title: '사계절 썰매장' },
]

const slideDelay = 6000

function ExploreButton() {
  const drag = useRef(null)
  const dragged = useRef(false)
  const explore = () => document.getElementById('guide')?.scrollIntoView({
    behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
  })

  return (
    <button
      type="button"
      className="hero-explore"
      aria-label="아래로 둘러보기"
      onPointerDown={event => {
        if (!event.isPrimary || event.button !== 0) return
        dragged.current = false
        drag.current = { id: event.pointerId, y: event.clientY, top: window.scrollY }
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        const start = drag.current
        if (start?.id !== event.pointerId) return
        const distance = start.y - event.clientY
        if (Math.abs(distance) > 6) dragged.current = true
        if (dragged.current) window.scrollTo({ top: start.top + distance, behavior: 'instant' })
      }}
      onLostPointerCapture={() => { drag.current = null }}
      onClick={event => {
        if (event.detail === 0) document.getElementById('guide')?.focus({ preventScroll: true })
        if (event.detail === 0 || !dragged.current) explore()
      }}
    >
      <span aria-hidden="true" />
    </button>
  )
}

export function HomeHero({ children }) {
  const [uploads, setUploads] = useState([])
  const [failed, setFailed] = useState([])
  const [selection, setSelection] = useState({ active: 0, previous: 0 })
  const [paused, setPaused] = useState(false)
  const [reduceMotion, setReduceMotion] = useState(false)
  const [visible, setVisible] = useState(!document.hidden)

  useEffect(() => {
    const controller = new AbortController()
    request('/home-images', { signal: controller.signal })
      .then(ids => {
        if (Array.isArray(ids)) setUploads(ids.map((id, index) => ({
          src: '/api/home-images/' + id, title: '설매 풍경 ' + (index + 1),
        })))
      })
      .catch(() => {})
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const syncMotion = () => setReduceMotion(media.matches)
    const syncVisibility = () => setVisible(!document.hidden)
    syncMotion()
    media.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncVisibility)
    return () => {
      media.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncVisibility)
    }
  }, [])

  const available = uploads.filter(scene => !failed.includes(scene.src))
  const scenes = available.length ? available : defaultScenes
  const total = scenes.length
  const index = selection.active % total
  const playing = total > 1 && !paused && !reduceMotion && visible

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setSelection({ active: (index + 1) % total, previous: index }), slideDelay)
    return () => window.clearTimeout(timer)
  }, [index, playing, total])

  function select(offset) {
    setSelection({ active: (index + offset + total) % total, previous: index })
  }

  const neighbors = new Set([index, selection.previous % total, (index + 1) % total, (index + total - 1) % total])
  return (
    <section className="hero" aria-label="설매 둘러보기">
      <div className="hero-media" aria-hidden="true">
        {scenes.map((scene, i) => neighbors.has(i) && (
          <img
            key={scene.src}
            className={index === i ? 'is-active' : undefined}
            src={scene.src}
            alt=""
            fetchPriority={index === i ? 'high' : 'low'}
            onError={() => {
              if (scene.src.startsWith('/api/')) setFailed(current => [...current, scene.src])
            }}
          />
        ))}
      </div>
      <div className="wrap hero-copy">
        <span className="visually-hidden" aria-live={playing ? 'off' : 'polite'}>
          {scenes[index].title} {index + 1} / {total}
        </span>
        {children}
      </div>
      {total > 1 && (
        <>
          <div className="hero-progress" aria-hidden="true">
            <span style={{ width: (100 / total) + '%', left: (index * 100 / total) + '%' }} />
          </div>
          <div className="banner-controls" role="group" aria-label="사진 슬라이드 조작">
            <button type="button" aria-label="이전 사진" onClick={() => select(-1)}>
              <span className="slide-chevron previous" aria-hidden="true" />
            </button>
            <button type="button" aria-label="다음 사진" onClick={() => select(1)}>
              <span className="slide-chevron" aria-hidden="true" />
            </button>
            {!reduceMotion && (
              <button type="button" aria-label={paused ? '자동 전환 시작' : '자동 전환 일시정지'} onClick={() => setPaused(value => !value)}>
                <span aria-hidden="true" className={paused ? 'slide-play' : 'slide-pause'} />
              </button>
            )}
          </div>
        </>
      )}
      <ExploreButton />
    </section>
  )
}

export function ImageManager({session}) {
  const [ids,setIds]=useState([]),[busy,setBusy]=useState(false),[msg,setMsg]=useState('')
  const refresh=()=>request('/home-images').then(setIds)
  useEffect(()=>{refresh().catch(e=>setMsg(e.message))},[])
  async function change(files,id) {
    setBusy(true);setMsg('')
    try {
      if(id) await request('/staff/home-images/'+id,{method:'DELETE',csrf:session.csrf})
      else for(const file of files){
        if(file.size>8*1024*1024)throw new Error('파일당 8MB 이하로 선택하세요.')
        const body=new FormData();body.append('file',file)
        await request('/staff/home-images',{method:'POST',csrf:session.csrf,body})
      }
    } catch(e){setMsg(e.message)} finally{try{await refresh()}catch(e){setMsg(e.message)}setBusy(false)}
  }
  return <fieldset disabled={busy}><h3>메인 화면 사진</h3><label>JPEG 사진 추가 (여러 장 선택 가능)
    <input type="file" accept="image/jpeg" multiple onChange={e=>{const files=Array.from(e.target.files);e.target.value='';change(files)}}/></label>
    <p role="status">{busy?'저장 중…':msg}</p>{ids.map((id,i)=><div key={id}><img width="100" src={'/api/home-images/'+id} alt={'메인 사진 '+(i+1)}/> <button type="button" onClick={()=>{if(window.confirm('이 사진을 삭제할까요?'))change(null,id)}}>삭제</button></div>)}</fieldset>
}
