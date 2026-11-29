import { useEffect, useState } from 'react'
import { request } from './api'

export function HomeHero({children}) {
  const [ids,setIds]=useState([]), [index,setIndex]=useState(0)
  useEffect(()=>{request('/home-images').then(setIds).catch(()=>{})},[])
  return <section className="hero" style={ids.length?{backgroundImage:`linear-gradient(90deg,#081625c9,transparent 85%),url(/api/home-images/${ids[index]})`}:undefined}>
    {children}
    {ids.length>1 && <div className="wrap banner-controls">
      <button aria-label="이전 사진" onClick={()=>setIndex((index+ids.length-1)%ids.length)}>‹</button>
      <span aria-live="polite">{index+1} / {ids.length}</span>
      <button aria-label="다음 사진" onClick={()=>setIndex((index+1)%ids.length)}>›</button>
    </div>}
  </section>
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
