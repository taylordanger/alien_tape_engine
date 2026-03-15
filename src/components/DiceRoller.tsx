import React, { useState, useEffect } from 'react'
import { yzeRoll } from '../lib/rolls'
import { performSkillRoll, stressResponse, panicRoll } from '../lib/rules'

export default function DiceRoller({ chars }: any){
  const [base, setBase] = useState(1)
  const [stress, setStress] = useState(0)
  const [last, setLast] = useState<any|null>(null)
  const [selectedChar, setSelectedChar] = useState<string | null>(null)
  const [attribute, setAttribute] = useState<'str'|'agl'|'wit'|'emp'>('str')
  const [skill, setSkill] = useState<number>(0)

  function logRoll(characterId:string | null, payload:any){
    try{
      const key = 'alien-tape:rolls'
      const cur = JSON.parse(localStorage.getItem(key)||'[]')
      cur.unshift({ ts: Date.now(), characterId, payload })
      localStorage.setItem(key, JSON.stringify(cur.slice(0,200)))
    }catch(e){}
  }

  const doRoll = () => {
    // compute base dice from attribute + skill when a char is selected
    let baseDice = base
    if(selectedChar){
      const c = (chars||[]).find((x:any)=>x.id===selectedChar)
      if(c){
        const attrVal = (attribute === 'str' ? c.str : attribute === 'agl' ? c.agl : attribute === 'wit' ? c.wit : c.emp) || 0
        baseDice = Math.max(0, attrVal + (skill||0))
      }
    }
    const res = performSkillRoll(baseDice, stress)
    setLast({r: res.roll, pushed: false, baseCount: baseDice, stressCount: stress, attribute, skill, successes: res.successes, stressTriggered: res.stressTriggered})
    logRoll(selectedChar, { type:'roll', r: res.roll, base: baseDice, stress, attribute, skill, successes: res.successes })
    if(res.stressTriggered){
      const sr = stressResponse((res.roll.stress.rolls || []).reduce((a:any,b:any)=>a+b,0) % 8)
      setLast(l=>({...l, stressResponse: sr}))
      alert(`Stress response triggered: ${sr}`)
    }
  }

  const doPush = () => {
    if(!last) return
    const newStress = last.stressCount + 1
    const r = yzeRoll(last.baseCount, newStress)
    setLast({...last, r, pushed: true, stressCount: newStress})
    logRoll(selectedChar, { type:'push', r, base: last.baseCount, stress: newStress })
  }

  return (
    <div className="panel">
      <h3>YZE Dice</h3>
      <div style={{display:'flex',gap:8,alignItems:'center'}}>
          <label>Char:
            <select value={selectedChar||''} onChange={e=>setSelectedChar(e.target.value||null)} style={{marginLeft:8}}>
              <option value="">— none —</option>
              {(chars||[]).map((c:any)=> <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
        </div>
      <div style={{display:'flex',gap:8,marginTop:8}}>
        <label>Base <input type="number" value={base} onChange={e=>setBase(parseInt(e.target.value||'0'))} style={{width:60}}/></label>
        <label>Stress <input type="number" value={stress} onChange={e=>setStress(parseInt(e.target.value||'0'))} style={{width:60}}/></label>
        <label style={{display:'flex',alignItems:'center',gap:6}}>Attribute:
          <select value={attribute} onChange={e=>setAttribute(e.target.value as any)}>
            <option value="str">STR</option>
            <option value="agl">AGL</option>
            <option value="wit">WIT</option>
            <option value="emp">EMP</option>
          </select>
        </label>
        <label>Skill <input type="number" value={skill} onChange={e=>setSkill(Number(e.target.value))} style={{width:60}}/></label>
      </div>
      <div style={{marginTop:8}}>
        <button className="btn" onClick={doRoll}>Roll</button>
        <button className="btn" onClick={doPush} style={{marginLeft:8}}>Push</button>
      </div>
      {last && (
        <div style={{marginTop:10}} className="panel">
          <div><strong>Base rolls:</strong> {last.r.base.rolls.join(', ')} (total {last.r.base.total})</div>
          <div><strong>Stress rolls:</strong> {last.r.stress.rolls.join(', ')} (total {last.r.stress.total})</div>
          <div style={{marginTop:6}}><em>{last.pushed ? 'Pushed roll' : 'Initial roll'}</em></div>
        </div>
      )}
      <div style={{marginTop:10}}>
        <h4>Recent Rolls</h4>
        <div style={{maxHeight:120,overflow:'auto'}}>
          {(JSON.parse(localStorage.getItem('alien-tape:rolls')||'[]') as any[]).slice(0,50).map((r,i)=>{
            const char = chars.find(c=>c.id===r.characterId)
            return (<div key={i} style={{padding:'6px 0',borderBottom:'1px dashed rgba(0,255,120,0.04)'}}>
              <div><strong>{char ? char.name : 'GM'}</strong> — {new Date(r.ts).toLocaleTimeString()}</div>
              <div style={{fontSize:12,color:'#cfefc6'}}>{JSON.stringify(r.payload)}</div>
            </div>)
          })}
        </div>
      </div>
    </div>
  )
}
