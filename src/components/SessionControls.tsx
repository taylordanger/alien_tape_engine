import React, { useEffect, useState } from 'react'
import { save, load } from '../lib/persist'

export default function SessionControls(){
  const [active, setActive] = useState<boolean>(false)
  const [sessionName, setSessionName] = useState<string>('')

  useEffect(()=>{
    const s = load('session', null)
    if(s){ setActive(true); setSessionName(s.name || 'Session') }
  },[])

  function start(){
    const name = sessionName || `Session-${new Date().toISOString()}`
    save('session', { name, startedAt: Date.now() })
    setActive(true)
  }

  function end(){
    save('lastSession', { name: sessionName, endedAt: Date.now() })
    save('session', null)
    setActive(false)
  }

  function exportSession(){
    try{
      const payload: any = {}
      payload.session = load('session', null)
      payload.characters = load('characters', [])
      payload.tokens = JSON.parse(localStorage.getItem('alien-tape:tokens') || '[]')
      const data = JSON.stringify(payload, null, 2)
      const blob = new Blob([data], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url; a.download = `${sessionName||'session'}.json`; a.click()
      URL.revokeObjectURL(url)
    }catch(e){ console.error(e) }
  }

  function importSession(file: File | null){
    if(!file) return
    const r = new FileReader()
    r.onload = ()=>{
      try{
        const obj = JSON.parse(String(r.result))
        save('session', obj.session || null)
        save('characters', obj.characters || [])
        localStorage.setItem('alien-tape:tokens', JSON.stringify(obj.tokens || []))
        setSessionName(obj.session?.name || '')
        setActive(!!obj.session)
      }catch(e){ console.error(e) }
    }
    r.readAsText(file)
  }

  function cloudSave(){
    try{ const snapshot = { session: load('session', null), characters: load('characters', []), tokens: JSON.parse(localStorage.getItem('alien-tape:tokens')||'[]'), ts: Date.now() }
      localStorage.setItem('alien-cloud', JSON.stringify(snapshot))
      console.log('Saved to cloud (local simulated)')
    }catch(e){ console.error(e) }
  }

  function cloudLoad(){
    try{ const s = localStorage.getItem('alien-cloud'); if(!s) return; const obj = JSON.parse(s); save('session', obj.session); save('characters', obj.characters); localStorage.setItem('alien-tape:tokens', JSON.stringify(obj.tokens||[])); setSessionName(obj.session?.name||''); setActive(!!obj.session) }catch(e){ console.error(e) }
  }

  return (
    <div className="panel">
      <h3>Session</h3>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <input placeholder="Session name" value={sessionName} onChange={e=>setSessionName(e.target.value)} />
        {!active ? <button className="btn" onClick={start}>Start</button> : <button className="btn" onClick={end}>End</button>}
        <button className="btn" onClick={exportSession}>Export</button>
        <label className="btn" style={{cursor:'pointer'}}>
          Import
          <input type="file" accept="application/json" onChange={(e)=>importSession(e.target.files && e.target.files[0] || null)} style={{display:'none'}} />
        </label>
        <button className="btn" onClick={cloudSave}>Cloud Save</button>
        <button className="btn" onClick={cloudLoad}>Cloud Load</button>
      </div>
      <div style={{marginTop:8}}>Status: {active ? 'Active' : 'Inactive'}</div>
    </div>
  )
}
