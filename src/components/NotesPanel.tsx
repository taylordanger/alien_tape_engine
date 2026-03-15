import React, { useEffect, useState } from 'react'

type Note = { id: string, title: string, body: string, ts:number }

export default function NotesPanel(){
  const [notes, setNotes] = useState<Note[]>([])
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')

  useEffect(()=>{
    try{ const s = localStorage.getItem('alien-tape:notes'); if(s) setNotes(JSON.parse(s)) }catch(e){}
  },[])

  useEffect(()=>{ try{ localStorage.setItem('alien-tape:notes', JSON.stringify(notes)) }catch(e){} }, [notes])

  function add(){
    if(!body) return
    const n: Note = { id: Math.random().toString(36).slice(2,9), title: title || `Note ${notes.length+1}`, body, ts: Date.now() }
    setNotes(ns=>[n, ...ns])
    setTitle(''); setBody('')
  }

  function remove(id:string){ setNotes(ns=>ns.filter(n=>n.id!==id)) }

  return (
    <div className="panel" aria-label="Notes">
      <h3>Notes</h3>
      <input aria-label="Note title" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
      <textarea aria-label="Note body" style={{width:'100%',height:80,marginTop:8}} value={body} onChange={e=>setBody(e.target.value)} />
      <div style={{display:'flex',gap:8,marginTop:8}}>
        <button className="btn" onClick={add}>Add Note</button>
      </div>
      <div style={{marginTop:8}}>
        {notes.map(n=> (
          <div key={n.id} style={{padding:8,borderBottom:'1px dashed rgba(0,255,120,0.06)'}}>
            <div style={{display:'flex',justifyContent:'space-between'}}>
              <div><strong>{n.title}</strong></div>
              <div><button className="btn" onClick={()=>remove(n.id)}>Delete</button></div>
            </div>
            <div style={{marginTop:6,whiteSpace:'pre-wrap'}}>{n.body}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
