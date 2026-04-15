import React, { useEffect, useState } from 'react'

type Sheet = { id: string, name: string, type: string, dataUrl: string, parsed?: any }

export default function CharacterSheets({ setChars }: any){
  const ATTR_MIN = 1
  const ATTR_MAX = 5
  const HEALTH_MIN = 1
  const HEALTH_MAX = 20
  const STRESS_MIN = 0
  const STRESS_MAX = 10
  const RESOLVE_MIN = 0
  const RESOLVE_MAX = 10

  const clampInt = (value: any, min: number, max: number) => {
    const n = Number(value)
    if(Number.isNaN(n)) return min
    return Math.max(min, Math.min(max, Math.round(n)))
  }

  const [sheets, setSheets] = useState<Sheet[]>([])
  const [message, setMessage] = useState('')

  useEffect(()=>{
    try{ const s = localStorage.getItem('alien-tape:sheets'); if(s) setSheets(JSON.parse(s)) }catch(e){}
  },[])

  useEffect(()=>{ try{ localStorage.setItem('alien-tape:sheets', JSON.stringify(sheets)) }catch(e){} }, [sheets])

  function importFile(file: File | null){
    if(!file) return
    const reader = new FileReader()
    reader.onload = ()=>{
      const dataUrl = String(reader.result)
      const id = Math.random().toString(36).slice(2,9)
        const newSheet = { id, name: file.name, type: file.type || 'application/octet-stream', dataUrl }
        setSheets(s => [newSheet, ...s])
        // attempt to parse PDF immediately if available
        if(file.type === 'application/pdf'){
          try{
            parsePdfAndAttach(file, id)
          }catch(e){ console.warn('pdf parse failed', e) }
        }
        setMessage(`Imported ${file.name}`)
    }
    reader.readAsDataURL(file)
  }

    async function parsePdfAndAttach(file: File, id: string){
      try{
        const pdfjs = await import('pdfjs-dist/build/pdf')
        // worker path if necessary
        try{ (pdfjs as any).GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.js' }catch(e){}
        const arrayBuf = await file.arrayBuffer()
        const doc = await (pdfjs as any).getDocument({ data: arrayBuf }).promise
        let text = ''
        for(let p=1;p<=doc.numPages;p++){
          const page = await doc.getPage(p)
          const content = await page.getTextContent()
          const pageText = content.items.map((it:any)=> (it.str || '') ).join(' ')
          text += '\n' + pageText
        }
        // simple extraction
        const parsed = extractStatsFromText(text)
        // attach parsed object to sheets state
        setSheets(s => s.map(sh => sh.id===id ? ({ ...sh, parsed }) : sh))
        setMessage(`Parsed ${file.name}`)
      }catch(err){
        setMessage('PDF parsing not available. Install pdfjs-dist to enable.')
        console.warn(err)
      }
    }

    function extractStatsFromText(text:string){
      const find = (re:RegExp, def:any='') => { const m = text.match(re); return m ? (m[1]||m[0]).trim() : def }
      const name = find(/Name[:\s]*([A-Z0-9 \-']{2,40})/i, '') || find(/^(\w[\w\s\-']{1,40})$/m, '')
      const profession = find(/Profession[:\s]*([A-Za-z \-]+)/i,'')
      const str = Number(find(/STR[:\s]*(\d{1,2})/i,'1'))
      const agl = Number(find(/AGL[:\s]*(\d{1,2})/i,'1'))
      const wit = Number(find(/WIT[:\s]*(\d{1,2})/i,'1'))
      const emp = Number(find(/EMP[:\s]*(\d{1,2})/i,'1'))
      const health = Number(find(/Health[:\s]*(\d{1,3})/i,'10'))
      const resolve = Number(find(/Resolve[:\s]*(\d{1,2})/i,'0'))
      const stress = Number(find(/Stress[:\s]*(\d{1,2})/i,'0'))
      return { name, profession, str, agl, wit, emp, health, resolve, stress }
    }

  function remove(id:string){ setSheets(s=>s.filter(x=>x.id!==id)) }

  function createFromSheetPrompt(defaultName:string){
    const name = prompt('Character name', defaultName) || defaultName
    const profession = prompt('Profession', '') || ''
    const str = Number(prompt('STR', '1')) || 1
    const agl = Number(prompt('AGL', '1')) || 1
    const wit = Number(prompt('WIT', '1')) || 1
    const emp = Number(prompt('EMP', '1')) || 1
    const health = Number(prompt('Health', '10')) || 10
    return { name, profession, str, agl, wit, emp, health }
  }

  function createFromSheet(s: Sheet){
    const data = s.parsed ? {
      name: prompt('Character name', s.parsed.name || s.name.replace(/\.[^/.]+$/, '')) || (s.parsed.name || s.name),
      profession: prompt('Profession', s.parsed.profession || '') || (s.parsed.profession || ''),
      str: Number(prompt('STR', String(s.parsed.str || 1))) || (s.parsed.str || 1),
      agl: Number(prompt('AGL', String(s.parsed.agl || 1))) || (s.parsed.agl || 1),
      wit: Number(prompt('WIT', String(s.parsed.wit || 1))) || (s.parsed.wit || 1),
      emp: Number(prompt('EMP', String(s.parsed.emp || 1))) || (s.parsed.emp || 1),
      health: Number(prompt('Health', String(s.parsed.health || 10))) || (s.parsed.health || 10),
      resolve: Number(prompt('Resolve', String(s.parsed.resolve || 0))) || (s.parsed.resolve || 0),
      stress: Number(prompt('Stress', String(s.parsed.stress || 0))) || (s.parsed.stress || 0)
    } : createFromSheetPrompt(s.name.replace(/\.[^/.]+$/, ''))
    try{
      const id = Math.random().toString(36).slice(2,9)
      const c = {
        id,
        ...data,
        str: clampInt(data.str, ATTR_MIN, ATTR_MAX),
        agl: clampInt(data.agl, ATTR_MIN, ATTR_MAX),
        wit: clampInt(data.wit, ATTR_MIN, ATTR_MAX),
        emp: clampInt(data.emp, ATTR_MIN, ATTR_MAX),
        health: clampInt(data.health, HEALTH_MIN, HEALTH_MAX),
        armor: 0,
        weapons: [],
        portrait: '',
        stress: clampInt(data.stress ?? 0, STRESS_MIN, STRESS_MAX),
        resolve: clampInt(data.resolve ?? 0, RESOLVE_MIN, RESOLVE_MAX)
      }
      const charsRaw = JSON.parse(localStorage.getItem('alien-tape:characters')||'[]')
      charsRaw.unshift(c)
      localStorage.setItem('alien-tape:characters', JSON.stringify(charsRaw))
      try{
        if(setChars) setChars(charsRaw)
        else {
          const rootSet = (window as any).__alien_setChars
          if(rootSet) rootSet(charsRaw)
        }
      }catch(e){}
      alert(`Created character ${c.name}`)
    }catch(e){ console.error(e) }
  }

  return (
    <div className="panel" aria-label="Character Sheets">
      <h3>Character Sheets</h3>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
        <label className="btn" style={{cursor:'pointer'}}>
          Upload
          <input aria-label="Upload character sheet" type="file" accept="application/pdf,image/*,application/json" onChange={(e)=>importFile(e.target.files && e.target.files[0] || null)} style={{display:'none'}} />
        </label>
        <div style={{color:'#bfffb8'}}>{message}</div>
      </div>
      <div style={{marginTop:8,display:'flex',flexDirection:'column',gap:6}}>
        {sheets.map(s=> (
          <div key={s.id} className="sheet-card ruled" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={{maxWidth:320,overflow:'hidden',textOverflow:'ellipsis'}}>
              <div style={{fontWeight:800,color:'#dbffea'}}>{s.name}</div>
              <div style={{fontSize:12,color:'#9fffc9'}}>{s.parsed ? `Parsed: ${s.parsed.name || s.parsed.profession || 'data'}` : 'Uploaded'}</div>
              {s.parsed && (
                <div style={{marginTop:6,fontSize:13}}>
                  <div><strong>{s.parsed.name}</strong> — {s.parsed.profession}</div>
                  <div style={{display:'flex',gap:8,marginTop:6}}>
                    <div>STR: {s.parsed.str}</div>
                    <div>AGL: {s.parsed.agl}</div>
                    <div>WIT: {s.parsed.wit}</div>
                    <div>EMP: {s.parsed.emp}</div>
                  </div>
                </div>
              )}
            </div>
            <div style={{display:'flex',gap:8}}>
              <a className="btn" href={s.dataUrl} download={s.name}>Download</a>
              <button className="btn" onClick={()=>createFromSheet(s)} style={{marginLeft:8}}>{s.parsed? 'Create from parsed' : 'Create Char'}</button>
              <button className="btn" onClick={()=>remove(s.id)} style={{marginLeft:8}}>Remove</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
