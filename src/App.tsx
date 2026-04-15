import React, { useState, useEffect } from 'react'
import TerminalUI from './components/TerminalUI'
import CharacterCard from './components/CharacterCard'
import CompendiumViewer from './components/CompendiumViewer'
import DiceRoller from './components/DiceRoller'
import Skirmish from './components/Skirmish/SkirmishBuilder'
import CharacterManager from './components/CharacterManager'
import CharacterRoster from './components/CharacterRoster'
import MobileDrawer from './components/MobileDrawer'
import SessionControls from './components/SessionControls'
import CharacterSheets from './components/CharacterSheets'
import NotesPanel from './components/NotesPanel'
import DMPanel from './components/DMPanel'
import { generateSessionCode, normalizeSessionCode, getOrCreateClientId } from './lib/session'
import { createSessionTransport, type SessionTransport } from './lib/realtime'

type Role = 'gm' | 'player'
type Participant = { id: string, name: string, role: Role, ready: boolean, lastSeen: number }

type SessionMessage =
  | { type: 'presence', sessionCode: string, senderId: string, name: string, role: Role, ready: boolean, ts: number }
  | { type: 'request_state', sessionCode: string, senderId: string, name: string, role: Role, ts: number }
  | { type: 'snapshot', sessionCode: string, senderId: string, chars: any[], selectedCharId: string | null, started: boolean, allowPlayerClaims: boolean, participants: Participant[], ts: number }
  | { type: 'state', sessionCode: string, senderId: string, chars: any[], selectedCharId: string | null, started: boolean, allowPlayerClaims: boolean, ts: number }
  | { type: 'claim_request', sessionCode: string, senderId: string, requesterName: string, characterId: string, ts: number }

export default function App() {
  const [role, setRole] = useState<Role | null>(null)
  const [log, setLog] = useState<string[]>(['Welcome, user. MU/TH/UR 6000 mainframe online.'])
  const [chars, setChars] = useState<any[]>([])
  const [selectedCharId, setSelectedCharId] = useState<string | null>(null)
  const [sessionCode, setSessionCode] = useState('')
  const [joinCodeInput, setJoinCodeInput] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [participants, setParticipants] = useState<Record<string, Participant>>({})
  const [sessionStarted, setSessionStarted] = useState(false)
  const [allowPlayerClaims, setAllowPlayerClaims] = useState(false)
  const [sessionWsUrl, setSessionWsUrl] = useState('')
  const [sessionWsInput, setSessionWsInput] = useState('')

  const [clientId] = useState(() => getOrCreateClientId())
  const transportRef = React.useRef<SessionTransport | null>(null)
  const applyingRemoteRef = React.useRef(false)
  const lastRemoteTsRef = React.useRef(0)

  function sendSessionMessage(msg: SessionMessage){
    transportRef.current?.send(msg)
  }

  const ownedByClient = chars.filter((c:any)=>c.ownerId === clientId)
  const claimableChars = chars.filter((c:any)=>!c.ownerId)

  function setCharsScopedToPlayer(updater: any){
    setChars((prev:any[])=>{
      const next = typeof updater === 'function' ? updater(prev) : updater
      const safeNext = Array.isArray(next) ? next : prev
      const keepOthers = prev.filter(c => c.ownerId !== clientId)
      const keepMine = safeNext.filter((c:any) => c.ownerId === clientId)
      return [...keepOthers, ...keepMine]
    })
  }

  useEffect(()=>{
    const roleFromQuery = new URLSearchParams(window.location.search).get('role')
    const sessionFromQuery = normalizeSessionCode(new URLSearchParams(window.location.search).get('session') || '')
    if(roleFromQuery === 'gm' || roleFromQuery === 'player'){
      setRole(roleFromQuery)
      try{ localStorage.setItem('alien-tape:role', roleFromQuery) }catch(e){}
    } else {
      try{
        const savedRole = localStorage.getItem('alien-tape:role')
        if(savedRole === 'gm' || savedRole === 'player') setRole(savedRole)
      }catch(e){}
    }

    try{
      const savedName = localStorage.getItem('alien-tape:playerName')
      setPlayerName(savedName || `Player-${clientId.slice(0,4)}`)
    }catch(_e){
      setPlayerName(`Player-${clientId.slice(0,4)}`)
    }

    if(sessionFromQuery){
      setSessionCode(sessionFromQuery)
      setJoinCodeInput(sessionFromQuery)
      try{ localStorage.setItem('alien-tape:sessionCode', sessionFromQuery) }catch(_e){}
    } else {
      try{
        const savedCode = normalizeSessionCode(localStorage.getItem('alien-tape:sessionCode') || '')
        if(savedCode){
          setSessionCode(savedCode)
          setJoinCodeInput(savedCode)
        }
      }catch(_e){}
    }

    try{
      const wsFromEnv = String((import.meta as any).env?.VITE_SESSION_WS_URL || '')
      const wsStored = localStorage.getItem('alien-tape:sessionWsUrl') || wsFromEnv
      setSessionWsUrl(wsStored)
      setSessionWsInput(wsStored)
    }catch(_e){}

    try{ const c = localStorage.getItem('alien-tape:characters'); if(c) setChars(JSON.parse(c)) }catch(e){}
    try{ const s = localStorage.getItem('alien-tape:selectedChar'); if(s) setSelectedCharId(s) }catch(e){}
    function onStorage(e:StorageEvent){ if(e.key === 'alien-tape:selectedChar') setSelectedCharId(e.newValue) }
    window.addEventListener('storage', onStorage)
    return ()=> window.removeEventListener('storage', onStorage)
  }, [clientId])

  useEffect(()=>{
    const t = createSessionTransport(sessionWsUrl)
    transportRef.current = t
    return ()=> t.close()
  }, [sessionWsUrl])

  useEffect(()=>{
    ;(window as any).__alien_setChars = setChars
    return ()=> { try{ delete (window as any).__alien_setChars }catch(e){} }
  }, [setChars])

  useEffect(()=>{
    if(!sessionCode) return
    const me: Participant = {
      id: clientId,
      name: playerName || `Player-${clientId.slice(0,4)}`,
      role: role || 'player',
      ready: role === 'player' ? ownedByClient.length > 0 : true,
      lastSeen: Date.now()
    }
    setParticipants(prev => ({ ...prev, [me.id]: me }))
    sendSessionMessage({ type: 'presence', sessionCode, senderId: clientId, name: me.name, role: me.role, ready: me.ready, ts: Date.now() })
  }, [sessionCode, role, selectedCharId, playerName, clientId, sessionWsUrl, ownedByClient.length])

  useEffect(()=>{
    const t = transportRef.current
    if(!t) return
    const unsubscribe = t.subscribe((msg: SessionMessage) => {
      if(!msg || !msg.sessionCode || msg.sessionCode !== sessionCode) return
      if(msg.type === 'presence'){
        setParticipants(prev => ({
          ...prev,
          [msg.senderId]: {
            id: msg.senderId,
            name: msg.name,
            role: msg.role,
            ready: msg.ready,
            lastSeen: msg.ts
          }
        }))
        return
      }

      if(msg.type === 'request_state'){
        if(role !== 'gm') return
        sendSessionMessage({
          type: 'snapshot',
          sessionCode,
          senderId: clientId,
          chars,
          selectedCharId,
          started: sessionStarted,
          allowPlayerClaims,
          participants: Object.values(participants),
          ts: Date.now()
        })
        return
      }

      if(msg.type === 'claim_request'){
        if(role !== 'gm') return
        if(!allowPlayerClaims) return
        setChars((prev:any[])=>prev.map((c:any)=>{
          if(c.id !== msg.characterId) return c
          if(c.ownerId && c.ownerId !== msg.senderId) return c
          return { ...c, ownerId: msg.senderId }
        }))
        setLog(l => [`Claim request accepted: ${msg.requesterName}`, ...l])
        return
      }

      if(msg.senderId === clientId) return
      if(msg.ts <= lastRemoteTsRef.current) return
      lastRemoteTsRef.current = msg.ts

      if(msg.type === 'snapshot' || msg.type === 'state'){
        applyingRemoteRef.current = true
        setChars(msg.chars || [])
        setSelectedCharId(msg.selectedCharId || null)
        setSessionStarted(Boolean(msg.started))
        setAllowPlayerClaims(Boolean(msg.allowPlayerClaims))
        if(msg.type === 'snapshot'){
          const map: Record<string, Participant> = {}
          for(const p of (msg.participants || [])) map[p.id] = p
          setParticipants(map)
        }
        window.setTimeout(()=>{ applyingRemoteRef.current = false }, 0)
      }
    })
    return ()=> unsubscribe()
  }, [sessionCode, role, chars, selectedCharId, sessionStarted, allowPlayerClaims, participants, clientId, sessionWsUrl])

  useEffect(()=>{
    if(!sessionCode) return
    if(applyingRemoteRef.current) return
    sendSessionMessage({
      type: 'state',
      sessionCode,
      senderId: clientId,
      chars,
      selectedCharId,
      started: sessionStarted,
      allowPlayerClaims,
      ts: Date.now()
    })
  }, [chars, selectedCharId, sessionStarted, allowPlayerClaims, sessionCode, clientId, sessionWsUrl])

  const [navOpen, setNavOpen] = useState(false)

  function setAndPersistRole(nextRole: Role){
    setRole(nextRole)
    try{ localStorage.setItem('alien-tape:role', nextRole) }catch(e){}
  }

  function applySessionTransport(){
    const next = sessionWsInput.trim()
    setSessionWsUrl(next)
    try{ localStorage.setItem('alien-tape:sessionWsUrl', next) }catch(_e){}
  }

  function createSessionAsGm(){
    const code = generateSessionCode(6)
    setSessionCode(code)
    setJoinCodeInput(code)
    setSessionStarted(false)
    const me: Participant = { id: clientId, name: 'Game Mother', role: 'gm', ready: true, lastSeen: Date.now() }
    setParticipants({ [clientId]: me })
    try{ localStorage.setItem('alien-tape:sessionCode', code) }catch(_e){}
    sendSessionMessage({ type: 'presence', sessionCode: code, senderId: clientId, name: me.name, role: me.role, ready: me.ready, ts: Date.now() })
  }

  function joinSession(){
    const code = normalizeSessionCode(joinCodeInput)
    if(!code) return
    setSessionCode(code)
    try{ localStorage.setItem('alien-tape:sessionCode', code) }catch(_e){}
    sendSessionMessage({ type: 'presence', sessionCode: code, senderId: clientId, name: playerName || `Player-${clientId.slice(0,4)}`, role: role || 'player', ready: role === 'player' ? Boolean(selectedCharId) : true, ts: Date.now() })
    sendSessionMessage({ type: 'request_state', sessionCode: code, senderId: clientId, name: playerName || `Player-${clientId.slice(0,4)}`, role: role || 'player', ts: Date.now() })
  }

  function leaveSession(){
    setSessionCode('')
    setJoinCodeInput('')
    setSessionStarted(false)
    setAllowPlayerClaims(false)
    setParticipants({})
    try{ localStorage.removeItem('alien-tape:sessionCode') }catch(_e){}
  }

  function requestClaim(characterId: string){
    if(!sessionCode || !characterId) return
    if(!allowPlayerClaims) return
    sendSessionMessage({
      type: 'claim_request',
      sessionCode,
      senderId: clientId,
      requesterName: playerName || `Player-${clientId.slice(0,4)}`,
      characterId,
      ts: Date.now()
    })
  }

  const participantsList = Object.values(participants).sort((a, b) => (a.role === 'gm' ? -1 : b.role === 'gm' ? 1 : a.name.localeCompare(b.name)))
  const readyPlayers = participantsList.filter(p => p.role === 'player' && p.ready).length
  const totalPlayers = participantsList.filter(p => p.role === 'player').length

  if(!role){
    return (
      <TerminalUI title="ALIEN • TAPE ENGINE" onOpenNav={()=>setNavOpen(v=>!v)} isNavOpen={navOpen}>
        <MobileDrawer open={navOpen} onClose={()=>setNavOpen(false)} />
        <div className="panel" aria-label="Choose app role">
          <h3>Choose Console</h3>
          <p style={{marginTop:6}}>Use one console for the Game Mother and a separate console for each player.</p>
          <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:8}}>
            <button className="btn" onClick={()=>setAndPersistRole('gm')}>Game Mother Console</button>
            <button className="btn" onClick={()=>setAndPersistRole('player')}>Player Console</button>
          </div>
          <div style={{marginTop:10,fontSize:12,color:'#cfefc6'}}>
            Quick links: add <strong>?role=gm</strong> or <strong>?role=player</strong> to the URL.
          </div>
        </div>
      </TerminalUI>
    )
  }

  if(role === 'player'){
    const active = ownedByClient.find(c=>c.id===selectedCharId) || ownedByClient[0] || null
    return (
      <TerminalUI title="PLAYER • CHARACTER CONSOLE" onOpenNav={()=>setNavOpen(v=>!v)} isNavOpen={navOpen}>
        <MobileDrawer open={navOpen} onClose={()=>setNavOpen(false)} />
        <div className="panel" style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <input placeholder="Player Name" value={playerName} onChange={e=>{ setPlayerName(e.target.value); try{ localStorage.setItem('alien-tape:playerName', e.target.value) }catch(_e){} }} style={{minWidth:160}} />
          <input placeholder="ws://host:7002" value={sessionWsInput} onChange={e=>setSessionWsInput(e.target.value)} style={{minWidth:180}} />
          <button className="btn" onClick={applySessionTransport}>Apply Transport</button>
          <input placeholder="Session Code" value={joinCodeInput} onChange={e=>setJoinCodeInput(normalizeSessionCode(e.target.value))} style={{minWidth:120}} />
          <button className="btn" onClick={joinSession}>Join Session</button>
          {sessionCode && <button className="btn" onClick={leaveSession}>Leave Session</button>}
          <div style={{fontSize:12,color:'#cfefc6'}}>Status: {sessionCode ? `Connected to ${sessionCode}` : 'Offline'}</div>
          <div style={{fontSize:12,color:'#cfefc6'}}>Transport: {sessionWsUrl ? 'WebSocket' : 'BroadcastChannel'}</div>
          <div style={{fontSize:12,color:'#cfefc6'}}>Claims: {allowPlayerClaims ? 'Enabled by GM' : 'Disabled by GM'}</div>
          {sessionCode && <div style={{fontSize:12,color:'#cfefc6'}}>Scenario: {sessionStarted ? 'Live' : 'Waiting for GM start'}</div>}
        </div>
        <div className="panel" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
          <h3 style={{margin:0}}>Step 1: Create New Character</h3>
          <button className="btn" onClick={()=>setAndPersistRole('gm')}>Switch to GM</button>
        </div>
        <div style={{marginTop:12}}>
          <CharacterManager chars={chars} setChars={setCharsScopedToPlayer} selectedCharId={selectedCharId} setSelectedCharId={setSelectedCharId} creationOnly currentUserId={clientId} isGm={false} />
        </div>
        <div style={{marginTop:12}}>
          {active ? <CharacterCard {...active} /> : <CharacterCard name="No Active Character" profession="Create one above" />}
        </div>
        {ownedByClient.length === 0 && claimableChars.length > 0 && (
          <div className="panel" style={{marginTop:12}}>
            <h4 style={{marginTop:0}}>Claim Existing Character</h4>
            <div style={{fontSize:12,color:'#cfefc6',marginBottom:8}}>
              This is available only when GM enables claims.
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:6}}>
              {claimableChars.map((c:any)=>(
                <div key={c.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8}}>
                  <div>{c.name} {c.profession ? `- ${c.profession}` : ''}</div>
                  <button className="btn" onClick={()=>requestClaim(c.id)} disabled={!allowPlayerClaims}>Claim</button>
                </div>
              ))}
            </div>
          </div>
        )}
      </TerminalUI>
    )
  }

  return (
    <TerminalUI title="GM • MOTHER CONSOLE" onOpenNav={()=>setNavOpen(v=>!v)} isNavOpen={navOpen}>
      <MobileDrawer open={navOpen} onClose={()=>setNavOpen(false)} />

      <div className="panel" style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
        <h4 style={{margin:0}}>Game Mother Session</h4>
        <button className="btn" onClick={()=>setAndPersistRole('player')}>Switch to Player</button>
      </div>

      <div className="panel" style={{marginTop:10}}>
        <h4 style={{marginTop:0}}>Session Backbone</h4>
        <div style={{display:'flex',gap:8,flexWrap:'wrap',alignItems:'center'}}>
          <button className="btn" onClick={createSessionAsGm}>Create Session</button>
          <input placeholder="ws://host:7002" value={sessionWsInput} onChange={e=>setSessionWsInput(e.target.value)} style={{minWidth:180}} />
          <button className="btn" onClick={applySessionTransport}>Apply Transport</button>
          <input placeholder="Session Code" value={joinCodeInput} onChange={e=>setJoinCodeInput(normalizeSessionCode(e.target.value))} style={{minWidth:120}} />
          <button className="btn" onClick={joinSession}>Join Existing</button>
          {sessionCode && <button className="btn" onClick={leaveSession}>Close/Leave</button>}
          <div style={{fontSize:12,color:'#cfefc6'}}>Active Code: {sessionCode || 'none'}</div>
          <div style={{fontSize:12,color:'#cfefc6'}}>Transport: {sessionWsUrl ? 'WebSocket' : 'BroadcastChannel'}</div>
          {sessionCode && <button className="btn" onClick={()=>setAllowPlayerClaims(v=>!v)}>{allowPlayerClaims ? 'Disable Claims' : 'Enable Claims'}</button>}
          {sessionCode && <button className="btn" onClick={()=>setSessionStarted(v=>!v)}>{sessionStarted ? 'Set Waiting' : 'Start Scenario'}</button>}
        </div>
        {sessionCode && (
          <div style={{marginTop:8,fontSize:12,color:'#cfefc6'}}>
            Players Ready: {readyPlayers}/{totalPlayers}
          </div>
        )}
        {participantsList.length > 0 && (
          <div style={{marginTop:8,display:'flex',flexDirection:'column',gap:4}}>
            {participantsList.map(p => (
              <div key={p.id} style={{fontSize:12}}>
                {p.role === 'gm' ? 'GM' : 'Player'}: {p.name} {p.ready ? 'READY' : 'NOT READY'}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="panel log">
        <h4>MU/TH/UR 6000 mainframe log</h4>
        <div className="logContent">
          {log.map((l, i) => <div key={i}>{l}</div>)}
        </div>
      </div>
      <div className="panel" style={{marginTop:22}}>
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

      <div style={{marginTop:12}}>
        <div className="flex-row">
          <div style={{flex:1}}>
            <div style={{display:'flex',gap:22,alignItems:'center'}}>
              {selectedCharId ? (() => {
                const sc = chars.find(c=>c.id===selectedCharId)
                return sc ? <CharacterCard {...sc} /> : <CharacterCard name="No One" profession="—" />
              })()
              : (<CharacterCard name="No Active Character" profession="—" />)
              }
            </div>
            <DiceRoller chars={chars} />
            <div style={{marginTop:12}}>
              <CharacterManager chars={chars} setChars={setChars} selectedCharId={selectedCharId} setSelectedCharId={setSelectedCharId} currentUserId={clientId} isGm participantOptions={participantsList} />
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
              <CharacterRoster chars={chars} onSelect={(id:any)=>{
                setSelectedCharId(id)
                try{ localStorage.setItem('alien-tape:selectedChar', String(id)) }catch(e){}
              }} />
            </div>
          </div>
        </div>

        <SessionControls />
        <Skirmish chars={chars} />
      </div>
    </TerminalUI>
  )
}
