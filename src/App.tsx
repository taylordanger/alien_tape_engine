import React, { useState, useEffect } from 'react'
import TerminalUI from './components/TerminalUI'
import CharacterCard from './components/CharacterCard'
import { rollDice } from './lib/dice'
import CompendiumViewer from './components/CompendiumViewer'
import DiceRoller from './components/DiceRoller'
import Skirmish from './components/Skirmish/Skirmish'
import CharacterManager from './components/CharacterManager'
import CharacterRoster from './components/CharacterRoster'
import MobileDrawer from './components/MobileDrawer'
import SessionControls from './components/SessionControls'
import CharacterSheets from './components/CharacterSheets'
import NotesPanel from './components/NotesPanel'
import DMPanel from './components/DMPanel'

export default function App() {
  const [log, setLog] = useState<string[]>(['Welcome, user. Ship AI online.'])
  const [chars, setChars] = useState<any[]>([])
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null)

  useEffect(()=>{
    try{ const c = localStorage.getItem('alien-tape:characters'); if(c) setChars(JSON.parse(c)) }catch(e){}
    try{ const s = localStorage.getItem('alien-tape:selectedChar'); if(s) setSelectedCharId(s) }catch(e){}
    function onStorage(e:StorageEvent){ if(e.key === 'alien-tape:selectedChar') setSelectedCharId(e.newValue) }
    window.addEventListener('storage', onStorage)
    return ()=> window.removeEventListener('storage', onStorage)
  },[])

  // expose a global helper so CharacterSheets can sync without prop plumbing in older code paths
  useEffect(()=>{
    ;(window as any).__alien_setChars = setChars
    return ()=> { try{ delete (window as any).__alien_setChars }catch(e){} }
  },[setChars])

  const [navOpen, setNavOpen] = useState(false)

  const doRoll = () => {
    const res = rollDice(2, 6)
    setLog(l => [`Roll: ${res.total} (${res.rolls.join(', ')})`, ...l])
  }

  return (
    <TerminalUI title="ALIEN • TAPE ENGINE" onOpenNav={()=>setNavOpen(v=>!v)} isNavOpen={navOpen}>
      <MobileDrawer open={navOpen} onClose={()=>setNavOpen(false)} />
      <div className="flex-row">
        <div style={{flex:1}}>
          <div style={{display:'flex',gap:12,alignItems:'center'}}>
            {selectedCharId ? (() => {
                const sc = chars.find(c=>c.id===selectedCharId)
                return sc ? <CharacterCard {...sc} /> : <CharacterCard name="No One" profession="—" />
              })()
              : (<CharacterCard name="No Active Character" profession="—" />)
            }
            <div>
              <button className="btn" onClick={doRoll}>Roll 2d6</button>
            </div>
          </div>
          <DiceRoller chars={chars} />
          <div style={{marginTop:12}}>
            <CharacterManager chars={chars} setChars={setChars} selectedCharId={selectedCharId} setSelectedCharId={setSelectedCharId} />
            <div style={{marginTop:12}}>
              <CharacterSheets setChars={setChars} />
            </div>
          </div>
        </div>
        <div style={{flex:1}}>
          <CompendiumViewer />
          <div style={{marginTop:12}}>
            <NotesPanel />
          </div>
          <div style={{marginTop:12}}>
            <DMPanel apiBase={(import.meta as any).env?.VITE_DM_API || 'http://localhost:7001/stories'} />
          </div>
          <div style={{marginTop:12}}>
            <CharacterRoster chars={chars} onSelect={(id:any)=>setSelectedCharId(id)} />
          </div>
          <div className="panel" style={{marginTop:12}}>
            <h3>Map / Image</h3>
            <input type="file" accept="image/*" onChange={(e)=>{
              const f = e.target.files && e.target.files[0]
              if(!f) return
              const url = URL.createObjectURL(f)
              setLog(l => [`Map uploaded: ${f.name}`, ...l])
              const img = document.getElementById('map-img') as HTMLImageElement | null
              if(img) img.src = url
            }} />
            <div className="mapBox"><img id="map-img" alt="map" /></div>
          </div>
        </div>
      </div>

      <div className="panel log">
        <h4>AI Log</h4>
        <div className="logContent">
          {log.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </div>
      <div style={{marginTop:12}}>
        <SessionControls />
        <Skirmish chars={chars} />
      </div>
    </TerminalUI>
  )
}
