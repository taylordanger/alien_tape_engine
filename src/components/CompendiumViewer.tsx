import React, { useState } from 'react'
import { getTables, findTableByName } from '../lib/data'
import { rollTable } from '../lib/rolls'

export default function CompendiumViewer(){
  const [query, setQuery] = useState('')
  const [log, setLog] = useState<string[]>([])

  const tables = getTables().filter(t => t.name.toLowerCase().includes(query.toLowerCase()))

  const doRoll = (t: any) =>{
    const r = rollTable(t)
    setLog(l => [`${t.name} → ${r.value}: ${r.result?.description || 'No result'}`, ...l])
  }

  return (
    <div className="panel">
      <h3>Compendium</h3>
      <input placeholder="Search tables..." value={query} onChange={e=>setQuery(e.target.value)} />
      <div style={{maxHeight:180,overflow:'auto',marginTop:8}}>
        {tables.map((t:any)=> (
          <div key={t._id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',padding:'6px 0'}}>
            <div>{t.name}</div>
            <div>
              <button className="btn" onClick={()=>doRoll(t)}>Roll</button>
            </div>
          </div>
        ))}
      </div>
      <div className="panel log" style={{marginTop:8}}>
        <h4>Recent</h4>
        <div className="logContent">{log.map((l,i)=><div key={i}>{l}</div>)}</div>
      </div>
    </div>
  )
}
