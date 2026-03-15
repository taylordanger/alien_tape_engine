import React, { useEffect, useState } from 'react'

const DEFAULT_API = '/stories'

export default function DMPanel({ apiBase }: { apiBase?: string }){
  const base = apiBase || DEFAULT_API
  const [stories, setStories] = useState<any[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [message, setMessage] = useState('')

  useEffect(()=>{ load() }, [])

  async function load(){
    try{
      const res = await fetch(base)
      if(!res.ok) throw new Error('fetch failed')
      const j = await res.json()
      setStories(j)
    }catch(e){
      // fallback to localStorage
      const j = JSON.parse(localStorage.getItem('alien-tape:stories')||'[]')
      setStories(j)
    }
  }

  async function create(){
    const payload = { title, body }
    try{
      const res = await fetch(base, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) })
      if(!res.ok) throw new Error('post failed')
      const j = await res.json()
      setStories(s=>[j, ...s])
      setTitle(''); setBody('')
      setMessage('Saved to DM backend')
    }catch(e){
      // fallback: persist locally
      const item = { id: Math.random().toString(36).slice(2,9), title, body, ts: Date.now() }
      const cur = [item, ...JSON.parse(localStorage.getItem('alien-tape:stories')||'[]')]
      localStorage.setItem('alien-tape:stories', JSON.stringify(cur))
      setStories(cur)
      setTitle(''); setBody('')
      setMessage('Saved locally (no DM backend)')
    }
  }

  async function remove(id:string){
    try{ const res = await fetch(`${base}/${id}`, { method:'DELETE' }); if(!res.ok) throw new Error('del failed'); setStories(s=>s.filter(x=>x.id!==id)); setMessage('Deleted') }catch(e){ const cur = (JSON.parse(localStorage.getItem('alien-tape:stories')||'[]')).filter((x:any)=>x.id!==id); localStorage.setItem('alien-tape:stories', JSON.stringify(cur)); setStories(cur); setMessage('Deleted locally') }
  }

  return (
    <div className="panel" aria-label="DM Panel">
      <h3>DM Panel</h3>
      <div style={{display:'flex',flexDirection:'column',gap:8}}>
        <input placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
        <textarea placeholder="Story body (markdown OK)" value={body} onChange={e=>setBody(e.target.value)} />
        <div style={{display:'flex',gap:8}}>
          <button className="btn" onClick={create}>Save Section</button>
          <div style={{alignSelf:'center',color:'#bfffb8'}}>{message}</div>
        </div>
      </div>
      <div style={{marginTop:12}}>
        <h4>Sections</h4>
        <div style={{maxHeight:240,overflow:'auto'}}>
          {stories.map(s=> (
            <div key={s.id} style={{padding:8,borderBottom:'1px dashed rgba(0,255,120,0.04)'}}>
              <div style={{display:'flex',justifyContent:'space-between'}}>
                <div><strong>{s.title}</strong> <small>{new Date(s.ts||0).toLocaleString()}</small></div>
                <div><button className="btn" onClick={()=>remove(s.id)}>Delete</button></div>
              </div>
              <div style={{marginTop:6,whiteSpace:'pre-wrap'}}>{s.body}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
