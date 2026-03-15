import React, { useRef, useState, useEffect } from 'react'
import { rollNdM, yzeRoll } from '../../lib/rolls'

type Token = { id: string, name: string, x: number, y: number, hp: number, color: string }

export default function Skirmish({ chars }: any){
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const imgRef = useRef<HTMLImageElement | null>(null)
  const [mapUrl, setMapUrl] = useState<string | null>(null)
  const [tokens, setTokens] = useState<Token[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mode, setMode] = useState<'select'|'add'|'move'|'obstacle'>('select')
  const [message, setMessage] = useState<string>('')
  const dragRef = useRef<{id:string,offsetX:number,offsetY:number}|null>(null)
  const [obstacles, setObstacles] = useState<Record<string,boolean>>({})
  // use chars from props when available
  const [charsState, setCharsState] = useState<any[]>([])
  const charsRef = chars || charsState
  const [attackerCharId, setAttackerCharId] = useState<string | null>(null)
  const [selectedWeaponId, setSelectedWeaponId] = useState<string | null>(null)
  const [pushAttack, setPushAttack] = useState<boolean>(false)

  useEffect(()=>{
    draw()
    // redraw on resize
    window.addEventListener('resize', draw)
    return ()=> window.removeEventListener('resize', draw)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapUrl, tokens, selectedId, obstacles])

  useEffect(()=>{
    // load saved tokens
    try{ const s = localStorage.getItem('alien-tape:tokens'); if(s) setTokens(JSON.parse(s)) }catch(e){}
    try{ const c = localStorage.getItem('alien-tape:characters'); if(c) setCharsState(JSON.parse(c)) }catch(e){}
    try{ const o = localStorage.getItem('alien-tape:obstacles'); if(o) setObstacles(JSON.parse(o)) }catch(e){}
  },[])

  useEffect(()=>{
    const el = document.getElementById('terminal-status')
    if(el) el.textContent = message
  },[message])

  useEffect(()=>{ try{ localStorage.setItem('alien-tape:tokens', JSON.stringify(tokens)) }catch(e){} }, [tokens])

  function setMapFromFile(f: File | null){
    if(!f) return
    const url = URL.createObjectURL(f)
    setMapUrl(url)
  }

  function addTokenAt(x:number,y:number){
    const id = Math.random().toString(36).slice(2,9)
    const color = ['#ff66cc','#66ffdd','#ffd166','#88aaff'][tokens.length%4]
    const t: Token = { id, name: `T${tokens.length+1}`, x, y, hp: 10, color }
    setTokens(ts=>[...ts,t])
    setSelectedId(id)
  }

  function onCanvasPointerDown(e: React.PointerEvent){
    const canvas = canvasRef.current
    if(!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.round((e.clientX - rect.left))
    const y = Math.round((e.clientY - rect.top))

    if(mode === 'add'){
      addTokenAt(x,y)
      setMessage('Token added')
      return
    }

    if(mode === 'obstacle'){
      // toggle obstacle at grid cell
      const cell = 40
      const gx = Math.max(0, Math.floor(x/cell))
      const gy = Math.max(0, Math.floor(y/cell))
      const key = `${gx},${gy}`
      setObstacles(o=>{ const n = {...o}; if(n[key]) delete n[key]; else n[key] = true; localStorage.setItem('alien-tape:obstacles', JSON.stringify(n)); return n })
      setMessage('Toggled obstacle')
      return
    }

    // check for token under cursor
    const found = tokens.find(t => Math.hypot(t.x-x, t.y-y) < 18)
    if(found){
      setSelectedId(found.id); setMessage(`Selected ${found.name}`)
      // start dragging if move mode
      if(mode === 'move'){
        dragRef.current = { id: found.id, offsetX: x - found.x, offsetY: y - found.y }
        const cv = canvasRef.current
        cv?.setPointerCapture(e.pointerId)
      }
      return
    }

    // if no token and move + selected, move selected to click with pathfinding
    if(mode === 'move' && selectedId){
      pathMove(selectedId, {x,y})
    }
  }

  function onCanvasPointerMove(e: React.PointerEvent){
    if(!dragRef.current) return
    const canvas = canvasRef.current
    if(!canvas) return
    const rect = canvas.getBoundingClientRect()
    const x = Math.round((e.clientX - rect.left))
    const y = Math.round((e.clientY - rect.top))
    const id = dragRef.current.id
    const offX = dragRef.current.offsetX
    const offY = dragRef.current.offsetY
    setTokens(ts=>ts.map(t=>t.id===id?{...t,x: x-offX, y: y-offY}:t))
  }

  function onCanvasPointerUp(e: React.PointerEvent){
    if(dragRef.current){ dragRef.current = null; const cv = canvasRef.current; cv?.releasePointerCapture(e.pointerId); setMessage('Drag ended') }
  }

  function draw(){
    const canvas = canvasRef.current
    const img = imgRef.current
    if(!canvas) return
    const ctx = canvas.getContext('2d')!
    // size canvas to container
    const container = canvas.parentElement!
    canvas.width = container.clientWidth
    canvas.height = 320
    // clear
    ctx.clearRect(0,0,canvas.width,canvas.height)
    // draw map image if present scaled to fit
    if(mapUrl && img){
      const iw = img.naturalWidth || img.width
      const ih = img.naturalHeight || img.height
      if(iw && ih){
        // fit image inside canvas preserving aspect
        const scale = Math.min(canvas.width/iw, canvas.height/ih)
        const w = iw*scale, h = ih*scale
        ctx.drawImage(img, 0,0, iw, ih, 0,0, w, h)
      }
    }
    // grid
    ctx.strokeStyle = 'rgba(255,255,255,0.03)'
    ctx.lineWidth = 1
    const cell = 40
    for(let x=0;x<canvas.width;x+=cell){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,canvas.height); ctx.stroke() }
    for(let y=0;y<canvas.height;y+=cell){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(canvas.width,y); ctx.stroke() }

    // obstacles
    ctx.fillStyle = 'rgba(0,80,0,0.7)'
    ctx.strokeStyle = 'rgba(0,200,80,0.6)'
    Object.keys(obstacles || {}).forEach(k=>{
      const [gx,gy] = k.split(',').map(Number)
      ctx.fillRect(gx*cell, gy*cell, cell, cell)
      ctx.strokeRect(gx*cell, gy*cell, cell, cell)
    })

    // draw tokens
    tokens.forEach(t => {
      ctx.beginPath()
      ctx.fillStyle = t.color
      ctx.strokeStyle = (t.id===selectedId) ? '#fff' : '#000'
      ctx.lineWidth = (t.id===selectedId) ? 2 : 1
      ctx.arc(t.x, t.y, 14, 0, Math.PI*2)
      ctx.fill()
      ctx.stroke()
      ctx.fillStyle = '#071017'
      ctx.font = '12px "Courier New", monospace'
      ctx.textAlign = 'center'
      ctx.fillText(`${t.name} (${t.hp})`, t.x, t.y+28)
    })
  }
  // A* pathfinder with diagonals and obstacle checking
  function pathMove(id: string, dest: {x:number,y:number}){
    const canvas = canvasRef.current
    if(!canvas) return
    const cell = 40
    const cols = Math.floor(canvas.width / cell)
    const rows = Math.floor(canvas.height / cell)
    const toGrid = (p:{x:number,y:number}) => ({ gx: Math.max(0, Math.min(cols-1, Math.floor(p.x/cell))), gy: Math.max(0, Math.min(rows-1, Math.floor(p.y/cell))) })
    const fromGrid = (g:{gx:number,gy:number}) => ({ x: g.gx*cell + Math.floor(cell/2), y: g.gy*cell + Math.floor(cell/2) })
    const startToken = tokens.find(t=>t.id===id); if(!startToken) return
    const start = toGrid({x:startToken.x,y:startToken.y})
    const goal = toGrid(dest)
    const key = (g:{gx:number,gy:number})=>`${g.gx},${g.gy}`
    const inBounds = (g:{gx:number,gy:number}) => g.gx>=0 && g.gy>=0 && g.gx<cols && g.gy<rows
    const isBlocked = (g:{gx:number,gy:number}) => !!obstacles[ key(g) ]
    const neighbors = (g:{gx:number,gy:number}) => {
      const dirs = [{dx:1,dy:0},{dx:-1,dy:0},{dx:0,dy:1},{dx:0,dy:-1},{dx:1,dy:1},{dx:1,dy:-1},{dx:-1,dy:1},{dx:-1,dy:-1}]
      return dirs.map(d=>({gx:g.gx+d.dx, gy:g.gy+d.dy})).filter(inBounds).filter(n=>!isBlocked(n))
    }
    const heuristic = (a:{gx:number,gy:number}, b:{gx:number,gy:number}) => Math.hypot(a.gx-b.gx, a.gy-b.gy)
    const startKey = key(start), goalKey = key(goal)
    const openSet = new Set([startKey])
    const came: Record<string,string|null> = {}
    const gScore: Record<string, number> = {}
    const fScore: Record<string, number> = {}
    gScore[startKey] = 0
    fScore[startKey] = heuristic(start, goal)
    came[startKey] = null
    while(openSet.size){
      // pick lowest fScore in openSet
      let currentKey: string | null = null
      let best = Infinity
      for(const k of Array.from(openSet)){
        const v = fScore[k] ?? Infinity
        if(v < best){ best = v; currentKey = k }
      }
      if(!currentKey) break
      if(currentKey === goalKey) break
      openSet.delete(currentKey)
      const [cgx,cgy] = currentKey.split(',').map(Number)
      const current = { gx: cgx, gy: cgy }
      for(const n of neighbors(current)){
        const nk = key(n)
        const tentative = (gScore[currentKey] || Infinity) + heuristic(current, n)
        if(tentative < (gScore[nk] || Infinity)){
          came[nk] = currentKey
          gScore[nk] = tentative
          fScore[nk] = tentative + heuristic(n, goal)
          openSet.add(nk)
        }
      }
    }
    if(!(came[goalKey] || startKey===goalKey)){ setMessage('No path found'); return }
    // reconstruct
    const pathGrids: {gx:number,gy:number}[] = []
    let cur: string | null = goalKey
    while(cur){ const [gx,gy] = cur.split(',').map(Number); pathGrids.push({gx,gy}); cur = came[cur] ?? null }
    pathGrids.reverse()
    // animate
    let i=0
    const interval = setInterval(()=>{
      if(i>=pathGrids.length){ clearInterval(interval); setMessage('Arrived'); return }
      const p = fromGrid(pathGrids[i])
      setTokens(ts=>ts.map(t=>t.id===id?{...t,x:p.x,y:p.y}:t))
      i++
    }, 100)
  }

  function handleAttack(){
    // legacy single-button attack kept for backward compatibility
    if(!selectedId){ setMessage('Select a target token first'); return }
    const target = tokens.find(t => t.id===selectedId)
    if(!target){ setMessage('Target not found'); return }
    setMessage('Select an attacker char and weapon, then press Resolve Combat')
  }

  function resolveCombat(){
    if(!selectedId){ setMessage('Select target token first'); return }
    if(!attackerCharId){ setMessage('Select attacker character'); return }
    const attacker = (charsRef||[]).find((c:any)=>c.id===attackerCharId)
    if(!attacker){ setMessage('Attacker data missing'); return }
    const w = (attacker.weapons||[]).find((x:any)=>x.id===selectedWeaponId)
    if(!w){ setMessage('Select a weapon'); return }
    const targetToken = tokens.find(t=>t.id===selectedId)
    if(!targetToken) return
    // roll using YZE: base dice 2, stress dice 1 if pushed
    const r = yzeRoll(2, pushAttack ? 1 : 0)
    const successes = [...r.base.rolls, ...r.stress.rolls].filter((d:any)=>d>=5).length
    const baseDmg = w.baseDamage || 1
    // try to find armor for token by name matching a character
    let armor = 0
    const defenderChar = (charsRef||[]).find((c:any)=>c.name === targetToken.name)
    if(defenderChar) armor = defenderChar.armor || 0
    const dmg = Math.max(0, baseDmg + successes - armor)
    setTokens(ts=>ts.map(t=> t.id===targetToken.id ? {...t, hp: Math.max(0, t.hp - dmg)} : t))
    // log roll
    try{
      const key = 'alien-tape:rolls'
      const cur = JSON.parse(localStorage.getItem(key)||'[]')
      cur.unshift({ ts: Date.now(), attacker: attacker.id, weapon: w.id, target: targetToken.id, roll: r, successes, dmg })
      localStorage.setItem(key, JSON.stringify(cur.slice(0,200)))
    }catch(e){}
    setMessage(`${attacker.name} → ${targetToken.name}: successes=${successes}, dmg=${dmg}`)
  }

  return (
    <div id="skirmish" className="panel skirmish-panel">
      <h3>Skirmish Simulator</h3>
      <div style={{display:'flex',gap:8}}>
        <div style={{flex:1}}>
          <div style={{marginBottom:8}}>
            <label>Upload Map: <input type="file" accept="image/*" onChange={(e)=>setMapFromFile(e.target.files && e.target.files[0] || null)} /></label>
          </div>
          <div style={{display:'flex',gap:6,marginBottom:8}}>
            <button className="btn" onClick={()=>setMode('select')} style={{opacity: mode==='select'?1:0.7}}>Select</button>
            <button className="btn" onClick={()=>setMode('add')} style={{opacity: mode==='add'?1:0.7}}>Add Token</button>
            <button className="btn" onClick={()=>setMode('move')} style={{opacity: mode==='move'?1:0.7}}>Move Token</button>
            <button className="btn" onClick={()=>setMode('obstacle')} style={{opacity: mode==='obstacle'?1:0.7}}>Toggle Obstacles</button>
            <button className="btn" onClick={handleAttack} style={{marginLeft:8}}>Attack (selected)</button>
          </div>
          <div style={{position:'relative',height:320}}>
                    <canvas ref={canvasRef}
                      role="application"
                      aria-label="Skirmish map canvas"
                      tabIndex={0}
                      onPointerDown={onCanvasPointerDown}
                      onPointerMove={onCanvasPointerMove}
                      onPointerUp={onCanvasPointerUp}
                      style={{width:'100%',height:320,display:'block',borderRadius:6}} />
            <img ref={imgRef} src={mapUrl||undefined} alt="map" style={{display:'none'}} onLoad={()=>draw()} />
          </div>
        </div>
        <div style={{width:260}}>
          <div style={{marginBottom:8}} className="panel">
            <h4>Tokens</h4>
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {tokens.map(t => (
                <div key={t.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div style={{display:'flex',alignItems:'center',gap:8}}>
                    <div style={{width:14,height:14,background:t.color,borderRadius:3}} />
                    <div>{t.name} <small>({t.hp})</small></div>
                  </div>
                  <div>
                    <button className="btn" onClick={()=>setSelectedId(t.id)} style={{marginRight:6}}>Select</button>
                    <button className="btn" onClick={()=>setTokens(ts=>ts.filter(x=>x.id!==t.id))}>Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="panel">
            <h4>Actions</h4>
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              <button className="btn" onClick={()=>{ setTokens([]); setMessage('Cleared tokens') }}>Clear Tokens</button>
              <button className="btn" onClick={()=>{ setTokens(ts=>ts.map((t,i)=>({...t, name: `P${i+1}`}))); setMessage('Renamed tokens') }}>Rename</button>
              <div style={{display:'flex',flexDirection:'column',gap:6,marginTop:6}}>
                <label>Attacker Character:
                    <select value={attackerCharId||''} onChange={e=>{ setAttackerCharId(e.target.value||null); setSelectedWeaponId(null) }} style={{width:'100%',marginTop:6}}>
                    <option value="">— none —</option>
                    {(charsRef||[]).map((c:any)=>(<option key={c.id} value={c.id}>{c.name}</option>))}
                  </select>
                </label>
                <label>Weapon:
                      <select value={selectedWeaponId||''} onChange={e=>setSelectedWeaponId(e.target.value||null)} style={{width:'100%',marginTop:6}}>
                    <option value="">— none —</option>
                    {(() => {
                      const c = (charsRef||[]).find((x:any)=>x.id===attackerCharId)
                      return (c?.weapons||[]).map((w:any)=>(<option key={w.id} value={w.id}>{w.name} +{w.baseDamage}</option>))
                    })()}
                  </select>
                </label>
                <label style={{display:'flex',alignItems:'center',gap:8}}><input type="checkbox" checked={pushAttack} onChange={e=>setPushAttack(e.target.checked)} /> Push</label>
                <button className="btn" onClick={()=>resolveCombat()}>Resolve Combat</button>
              </div>
            </div>
          </div>
          <div className="panel" style={{marginTop:8}}>
            <h4>Status</h4>
            <div>{message}</div>
            <div style={{marginTop:6}}>Selected: {selectedId || '-'}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
