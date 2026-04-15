import React, { useEffect, useState } from 'react'
import { save, load } from '../lib/persist'
import { ALL_PORTRAIT_OPTIONS, getRandomPortraitSrc } from '../lib/portraits'

type Weapon = { id: string, name: string, baseDamage: number, damageType: string }
type Character = { id: string, name: string, profession: string, str:number, agl:number, wit:number, emp:number, health:number, armor?: number, weapons?: Weapon[], stress?: number, resolve?: number, portrait?: string, ownerId?: string }
type PortraitLibraryItem = { id: string, name: string, src: string }

const RANDOM_NAME_PREFIX = ['Rhea', 'Dax', 'Iris', 'Nova', 'Cade', 'Mara', 'Voss', 'Juno', 'Kane', 'Lyra']
const RANDOM_NAME_SUFFIX = ['Mercer', 'Rook', 'Halden', 'Quill', 'Dray', 'Sable', 'Kestrel', 'Reyes', 'Knox', 'Vale']
const RANDOM_PROFILES = [
  { profession: 'Colonial Marine', armorMin: 2, armorMax: 5, weapons: [{ name: 'Pulse Rifle', baseDamage: 2, damageType: 'physical' }, { name: 'Combat Knife', baseDamage: 1, damageType: 'physical' }] },
  { profession: 'Pilot', armorMin: 0, armorMax: 2, weapons: [{ name: 'Service Pistol', baseDamage: 1, damageType: 'physical' }] },
  { profession: 'Scientist', armorMin: 0, armorMax: 1, weapons: [{ name: 'Stun Baton', baseDamage: 1, damageType: 'energy' }] },
  { profession: 'Medic', armorMin: 0, armorMax: 2, weapons: [{ name: 'Emergency Sidearm', baseDamage: 1, damageType: 'physical' }] },
  { profession: 'Roughneck', armorMin: 1, armorMax: 4, weapons: [{ name: 'Cutting Torch', baseDamage: 2, damageType: 'energy' }, { name: 'Wrench', baseDamage: 1, damageType: 'physical' }] },
  { profession: 'Company Agent', armorMin: 0, armorMax: 2, weapons: [{ name: 'Compact Pistol', baseDamage: 1, damageType: 'physical' }] }
]

export default function CharacterManager({ chars: externalChars, setChars: setExternalChars, selectedCharId, setSelectedCharId, creationOnly = false, currentUserId = '', isGm = false, participantOptions = [] }: any){
  const ATTR_MIN = 1
  const ATTR_MAX = 5
  const ATTR_START_BUDGET = 14
  const HEALTH_MIN = 1
  const HEALTH_MAX = 20
  const ARMOR_MIN = 0
  const ARMOR_MAX = 20
  const STRESS_MIN = 0
  const STRESS_MAX = 10
  const RESOLVE_MIN = 0
  const RESOLVE_MAX = 10

  const clampInt = (value: any, min: number, max: number) => {
    const n = Number(value)
    if(Number.isNaN(n)) return min
    return Math.max(min, Math.min(max, Math.round(n)))
  }

  const [chars, setChars] = useExternalOrLocal(externalChars, setExternalChars)
  const [name, setName] = useState('')
  const [profession, setProfession] = useState('')
  const [newStr, setNewStr] = useState(3)
  const [newAgl, setNewAgl] = useState(3)
  const [newWit, setNewWit] = useState(4)
  const [newEmp, setNewEmp] = useState(4)
  const [newPortrait, setNewPortrait] = useState('')
  const [newPortraitUrl, setNewPortraitUrl] = useState('')
  const [portraitLibrary, setPortraitLibrary] = useState<PortraitLibraryItem[]>([])
  const [libraryUrl, setLibraryUrl] = useState('')
  const [formError, setFormError] = useState('')
  const [weaponName, setWeaponName] = useState('')
  const [weaponDmg, setWeaponDmg] = useState(1)
  const [weaponType, setWeaponType] = useState('physical')

  useEffect(()=>{ save('characters', chars) }, [chars])
  useEffect(()=>{
    try{
      const s = localStorage.getItem('alien-tape:portraitLibrary')
      if(s) setPortraitLibrary(JSON.parse(s))
    }catch(e){}
  },[])
  useEffect(()=>{
    try{ localStorage.setItem('alien-tape:portraitLibrary', JSON.stringify(portraitLibrary)) }catch(e){}
  }, [portraitLibrary])

  // helper to support external state or local state
  function useExternalOrLocal(eChars:any, eSetter:any){
    const [localChars, setLocalChars] = React.useState<Character[]>([])
    useEffect(()=>{ try{ const s = localStorage.getItem('alien-tape:characters'); if(s) setLocalChars(JSON.parse(s)) }catch(e){} }, [])
    useEffect(()=>{ try{ localStorage.setItem('alien-tape:characters', JSON.stringify(eChars || localChars)) }catch(e){} }, [eChars, localChars])
    return eChars ? [eChars, eSetter] : [localChars, setLocalChars]
  }

  function add(){
    const trimmedName = name.trim()
    const attrTotal = newStr + newAgl + newWit + newEmp
    if(!trimmedName){
      setFormError('Character name is required.')
      return
    }
    if(attrTotal !== ATTR_START_BUDGET){
      setFormError(`Starting attributes must total ${ATTR_START_BUDGET}.`)
      return
    }
    const id = Math.random().toString(36).slice(2,9)
    const c: Character = {
      id,
      name: trimmedName,
      profession: profession.trim(),
      str: clampInt(newStr, ATTR_MIN, ATTR_MAX),
      agl: clampInt(newAgl, ATTR_MIN, ATTR_MAX),
      wit: clampInt(newWit, ATTR_MIN, ATTR_MAX),
      emp: clampInt(newEmp, ATTR_MIN, ATTR_MAX),
      health: 10,
      armor: 0,
      weapons: [],
      stress: 0,
      resolve: 0,
      portrait: newPortrait || '',
      ownerId: currentUserId || undefined
    }
    if(!playerCanCreate) return
    setChars(cs => [...cs, c])
    selectChar(id)
    setName('')
    setProfession('')
    setNewStr(3)
    setNewAgl(3)
    setNewWit(4)
    setNewEmp(4)
    setNewPortrait('')
    setFormError('')
  }
  function applyNewPortraitUrl(){
    const trimmed = newPortraitUrl.trim()
    if(!trimmed) return
    setNewPortrait(trimmed)
    setNewPortraitUrl('')
  }

  async function addPortraitFiles(files: FileList | null){
    if(!files || files.length === 0) return
    const list = Array.from(files).filter(f=>f.type.startsWith('image/'))
    if(list.length === 0) return

    const loaded = await Promise.all(list.map(file => new Promise<PortraitLibraryItem | null>((resolve)=>{
      const r = new FileReader()
      r.onload = ()=> resolve({
        id: Math.random().toString(36).slice(2,10),
        name: file.name,
        src: String(r.result || '')
      })
      r.onerror = ()=> resolve(null)
      r.readAsDataURL(file)
    })))

    const items = loaded.filter((x): x is PortraitLibraryItem => Boolean(x && x.src))
    if(items.length) setPortraitLibrary(cur => [...items, ...cur].slice(0, 200))
  }

  function addPortraitUrlToLibrary(){
    const trimmed = libraryUrl.trim()
    if(!trimmed) return
    const nameGuess = trimmed.split('/').pop() || `portrait-${Date.now()}`
    setPortraitLibrary(cur => [
      { id: Math.random().toString(36).slice(2,10), name: nameGuess, src: trimmed },
      ...cur
    ].slice(0, 200))
    setLibraryUrl('')
  }

  function removePortraitFromLibrary(id: string){
    setPortraitLibrary(cur => cur.filter(p => p.id !== id))
  }

  function clearPortraitLibrary(){
    if(!confirm('Remove all portraits from shared library?')) return
    setPortraitLibrary([])
  }

  function pickRandom<T>(items: T[]): T {
    return items[Math.floor(Math.random() * items.length)]
  }

  function generateRandomAttributes(){
    const out = { str: 1, agl: 1, wit: 1, emp: 1 }
    let remaining = ATTR_START_BUDGET - 4
    const keys: Array<'str' | 'agl' | 'wit' | 'emp'> = ['str', 'agl', 'wit', 'emp']
    while(remaining > 0){
      const k = pickRandom(keys)
      if(out[k] < ATTR_MAX){
        out[k] += 1
        remaining -= 1
      }
    }
    return out
  }

  function createRandomCharacter(){
    if(!playerCanCreate) return
    const attrs = generateRandomAttributes()
    const profile = pickRandom(RANDOM_PROFILES)
    const id = Math.random().toString(36).slice(2,9)
    const generatedName = `${pickRandom(RANDOM_NAME_PREFIX)} ${pickRandom(RANDOM_NAME_SUFFIX)}`
    const generatedWeapons: Weapon[] = profile.weapons.map((w, i) => ({
      id: `${id}-w${i}`,
      name: w.name,
      baseDamage: w.baseDamage,
      damageType: w.damageType
    }))
    const portraitPool = portraitLibrary.map(p => p.src)
    const portraitSrc = portraitPool.length ? pickRandom(portraitPool) : getRandomPortraitSrc()
    const c: Character = {
      id,
      name: generatedName,
      profession: profile.profession,
      str: attrs.str,
      agl: attrs.agl,
      wit: attrs.wit,
      emp: attrs.emp,
      health: clampInt(7 + attrs.str + Math.floor(Math.random() * 3), HEALTH_MIN, HEALTH_MAX),
      armor: clampInt(profile.armorMin + Math.floor(Math.random() * (profile.armorMax - profile.armorMin + 1)), ARMOR_MIN, ARMOR_MAX),
      weapons: generatedWeapons,
      stress: clampInt(Math.floor(Math.random() * 3), STRESS_MIN, STRESS_MAX),
      resolve: clampInt(1 + Math.floor(Math.random() * 3), RESOLVE_MIN, RESOLVE_MAX),
      portrait: portraitSrc,
      ownerId: currentUserId || undefined
    }
    setChars(cs => [...cs, c])
    selectChar(id)
  }


  function readImageAsDataUrl(file: File | null, onDone: (src: string) => void){
    if(!file) return
    if(!file.type.startsWith('image/')) return
    const r = new FileReader()
    r.onload = ()=> onDone(String(r.result || ''))
    r.readAsDataURL(file)
  }

  function setNewPortraitFromFile(file: File | null){
    readImageAsDataUrl(file, (src)=>{ if(src) setNewPortrait(src) })
  }

  function setCharacterPortraitFromFile(charId: string, file: File | null){
    readImageAsDataUrl(file, (src)=>{ if(src) updateChar(charId, { portrait: src }) })
  }

  function addWeaponTo(charId:string){
    if(!weaponName) return
    setChars(cs => cs.map(c => {
      if(c.id !== charId) return c
      const w: Weapon = { id: Math.random().toString(36).slice(2,8), name: weaponName, baseDamage: Number(weaponDmg)||1, damageType: weaponType }
      return {...c, weapons: [...(c.weapons||[]), w] }
    }))
    setWeaponName(''); setWeaponDmg(1); setWeaponType('physical')
  }

  function removeWeapon(charId:string, wid:string){
    setChars(cs=>cs.map(c=> c.id===charId?{...c, weapons:(c.weapons||[]).filter(w=>w.id!==wid)}:c))
  }

  function remove(id:string){
    setChars(cs=>cs.filter(c=>c.id!==id))
    if(selectedCharId === id){
      try{
        if(setSelectedCharId) setSelectedCharId(null)
        localStorage.removeItem('alien-tape:selectedChar')
      }catch(e){}
    }
  }

  const newAttrTotal = newStr + newAgl + newWit + newEmp
  const ownedChars = currentUserId ? chars.filter((c:any)=>c.ownerId === currentUserId) : []
  const playerCanCreate = isGm || !creationOnly || ownedChars.length === 0
  const canAdd = Boolean(name.trim()) && newAttrTotal === ATTR_START_BUDGET

  function selectChar(id:string){
    try{
      if(setSelectedCharId) setSelectedCharId(id)
      localStorage.setItem('alien-tape:selectedChar', id)
    }catch(e){}
  }

  // inline edit handlers
  function updateChar(id:string, patch:Partial<Character>){
    setChars(cs=>cs.map(c=> c.id===id ? {...c, ...patch} : c))
  }

  // drag/drop ordering
  const dragIndexRef = React.useRef<number | null>(null)
  function onDragStart(e: React.DragEvent, idx:number){ dragIndexRef.current = idx; e.dataTransfer?.setData('text/plain','drag') }
  function onDragOver(e: React.DragEvent){ e.preventDefault() }
  function onDrop(e: React.DragEvent, idx:number){ e.preventDefault(); const di = dragIndexRef.current; if(di==null) return; const arr = [...chars]; const [item] = arr.splice(di,1); arr.splice(idx,0,item); setChars(arr); dragIndexRef.current = null }

  return (
    <div className="panel">
      <h3>Characters</h3>
      <div style={{display:'flex',gap:8}}>
        <input placeholder="Name" value={name} onChange={e=>{ setName(e.target.value); if(formError) setFormError('') }} />
        <input placeholder="Profession" value={profession} onChange={e=>setProfession(e.target.value)} />
        <select value={newPortrait} onChange={e=>setNewPortrait(e.target.value)} aria-label="New character portrait">
          <option value="">No portrait selected</option>
          {ALL_PORTRAIT_OPTIONS.map(o => <option key={o.key} value={o.src}>{o.label}</option>)}
        </select>
        <label className="btn" style={{cursor:'pointer'}}>
          Upload Portrait
          <input
            type="file"
            accept="image/*"
            onChange={(e)=>setNewPortraitFromFile(e.target.files && e.target.files[0] || null)}
            style={{display:'none'}}
          />
        </label>
        <input
          placeholder="Portrait URL"
          value={newPortraitUrl}
          onChange={e=>setNewPortraitUrl(e.target.value)}
          style={{minWidth:180}}
        />
        <button className="btn" type="button" onClick={applyNewPortraitUrl}>Use URL</button>
        <button className="btn" type="button" onClick={()=>setNewPortrait(getRandomPortraitSrc())}>Random Portrait</button>
        <button className="btn" type="button" onClick={createRandomCharacter} disabled={!playerCanCreate}>Random Character</button>
        <button className="btn" onClick={add} disabled={!canAdd || !playerCanCreate}>Add</button>
      </div>
      {!playerCanCreate && (
        <div style={{marginTop:6,fontSize:12,color:'#ffb0b0'}}>
          You already have a character in this session. Only the Game Mother can create additional ones.
        </div>
      )}
      <div style={{marginTop:6,fontSize:12,color:'#cfefc6'}}>
        For realistic portraits, use Upload Portrait or Use URL with your own image assets.
      </div>
      <div style={{marginTop:10,border:'1px solid rgba(180,255,220,0.14)',padding:10,borderRadius:8}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:8,flexWrap:'wrap'}}>
          <strong>Portrait Library (Shared)</strong>
          <div style={{display:'flex',gap:8,flexWrap:'wrap'}}>
            <label className="btn" style={{cursor:'pointer',marginTop:0,padding:'8px 10px',minHeight:30}}>
              Import Images
              <input type="file" accept="image/*" multiple onChange={(e)=>addPortraitFiles(e.target.files)} style={{display:'none'}} />
            </label>
            <input
              placeholder="https://example.com/portrait.jpg"
              value={libraryUrl}
              onChange={e=>setLibraryUrl(e.target.value)}
              style={{minWidth:220}}
            />
            <button className="btn" type="button" onClick={addPortraitUrlToLibrary} style={{marginTop:0,padding:'8px 10px',minHeight:30}}>Add URL</button>
            {portraitLibrary.length > 0 && (
              <button className="btn" type="button" onClick={clearPortraitLibrary} style={{marginTop:0,padding:'8px 10px',minHeight:30}}>Clear</button>
            )}
          </div>
        </div>
        {portraitLibrary.length === 0 ? (
          <div style={{marginTop:8,fontSize:12,color:'#cfefc6'}}>GM can preload a portrait set here, then players can click one below to use during character creation.</div>
        ) : (
          <div style={{display:'flex',flexWrap:'wrap',gap:8,marginTop:10}}>
            {portraitLibrary.map(p => (
              <div key={p.id} style={{width:98,border:'1px solid rgba(180,255,220,0.16)',padding:6,borderRadius:6,background:'rgba(0,0,0,0.25)'}}>
                <img src={p.src} alt={p.name} style={{width:'100%',height:118,objectFit:'cover',display:'block',border:'1px solid rgba(180,255,220,0.2)'}} />
                <div title={p.name} style={{fontSize:10,marginTop:5,whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis'}}>{p.name}</div>
                <button className="btn" type="button" onClick={()=>setNewPortrait(p.src)} style={{marginTop:6,padding:'6px 8px',minHeight:26,width:'100%'}}>Use</button>
                {!creationOnly && selectedCharId && (
                  <button className="btn" type="button" onClick={()=>updateChar(selectedCharId, { portrait: p.src })} style={{marginTop:6,padding:'6px 8px',minHeight:26,width:'100%'}}>Use Selected</button>
                )}
                <button className="btn" type="button" onClick={()=>removePortraitFromLibrary(p.id)} style={{marginTop:6,padding:'6px 8px',minHeight:26,width:'100%'}}>Remove</button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div style={{display:'flex',gap:8,marginTop:8,flexWrap:'wrap',alignItems:'center'}}>
        <label>STR <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={newStr} onChange={e=>{ setNewStr(clampInt(e.target.value, ATTR_MIN, ATTR_MAX)); if(formError) setFormError('') }} style={{width:64}} /></label>
        <label>AGL <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={newAgl} onChange={e=>{ setNewAgl(clampInt(e.target.value, ATTR_MIN, ATTR_MAX)); if(formError) setFormError('') }} style={{width:64}} /></label>
        <label>WIT <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={newWit} onChange={e=>{ setNewWit(clampInt(e.target.value, ATTR_MIN, ATTR_MAX)); if(formError) setFormError('') }} style={{width:64}} /></label>
        <label>EMP <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={newEmp} onChange={e=>{ setNewEmp(clampInt(e.target.value, ATTR_MIN, ATTR_MAX)); if(formError) setFormError('') }} style={{width:64}} /></label>
        <small>Start Total: {newAttrTotal}/{ATTR_START_BUDGET}</small>
      </div>
      {formError && (
        <div style={{marginTop:6,color:'#ffb0b0'}}>{formError}</div>
      )}
      <div style={{marginTop:6,fontSize:12,color:'#cfefc6'}}>
        New character limits: attributes {ATTR_MIN}-{ATTR_MAX}, total must equal {ATTR_START_BUDGET}.
      </div>
      {!creationOnly && (
      <div style={{marginTop:8}}>
        {chars.map((c, idx)=> (
          <div key={c.id} draggable onDragStart={(e)=>onDragStart(e, idx)} onDragOver={onDragOver} onDrop={(e)=>onDrop(e, idx)} style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',padding:'6px 0'}}>
            <div style={{flex:1}}>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <input value={c.name} onChange={e=>updateChar(c.id,{name:e.target.value})} style={{fontWeight:700}} />
                <input value={c.profession} onChange={e=>updateChar(c.id,{profession:e.target.value})} />
                <select value={c.portrait || ''} onChange={e=>updateChar(c.id,{portrait:e.target.value})} aria-label={`Portrait for ${c.name}`}>
                  <option value="">No portrait selected</option>
                  {ALL_PORTRAIT_OPTIONS.map(o => <option key={o.key} value={o.src}>{o.label}</option>)}
                </select>
                <label className="btn" style={{cursor:'pointer',marginTop:0,padding:'8px 10px',minHeight:30}}>
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e)=>setCharacterPortraitFromFile(c.id, e.target.files && e.target.files[0] || null)}
                    style={{display:'none'}}
                  />
                </label>
                <input
                  placeholder="Portrait URL"
                  value={c.portrait || ''}
                  onChange={e=>updateChar(c.id, { portrait: e.target.value.trim() })}
                  style={{minWidth:180}}
                />
                <div style={{marginLeft:8}}><small>HP: <input type="number" min={HEALTH_MIN} max={HEALTH_MAX} value={c.health} onChange={e=>updateChar(c.id,{health:clampInt(e.target.value, HEALTH_MIN, HEALTH_MAX)})} style={{width:64}} /></small></div>
                <div><small>ARM: <input type="number" min={ARMOR_MIN} max={ARMOR_MAX} value={c.armor||0} onChange={e=>updateChar(c.id,{armor:clampInt(e.target.value, ARMOR_MIN, ARMOR_MAX)})} style={{width:64}} /></small></div>
              </div>
              {isGm && (
                <div style={{display:'flex',gap:8,marginTop:6,alignItems:'center'}}>
                  <label>Owner:</label>
                  <select value={c.ownerId || ''} onChange={e=>updateChar(c.id, { ownerId: e.target.value || undefined })} aria-label={`Owner for ${c.name}`}>
                    <option value="">Unassigned</option>
                    {participantOptions.filter((p:any)=>p.role==='player').map((p:any)=>(
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>
              )}
              <div style={{display:'flex',gap:8,marginTop:8}}>
                <label>STR <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={c.str} onChange={e=>updateChar(c.id,{str:clampInt(e.target.value, ATTR_MIN, ATTR_MAX)})} style={{width:56}} /></label>
                <label>AGL <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={c.agl} onChange={e=>updateChar(c.id,{agl:clampInt(e.target.value, ATTR_MIN, ATTR_MAX)})} style={{width:56}} /></label>
                <label>WIT <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={c.wit} onChange={e=>updateChar(c.id,{wit:clampInt(e.target.value, ATTR_MIN, ATTR_MAX)})} style={{width:56}} /></label>
                <label>EMP <input type="number" min={ATTR_MIN} max={ATTR_MAX} value={c.emp} onChange={e=>updateChar(c.id,{emp:clampInt(e.target.value, ATTR_MIN, ATTR_MAX)})} style={{width:56}} /></label>
              </div>
              <div style={{display:'flex',gap:8,marginTop:6}}>
                <label>Stress <input type="number" min={STRESS_MIN} max={STRESS_MAX} value={c.stress||0} onChange={e=>updateChar(c.id,{stress:clampInt(e.target.value, STRESS_MIN, STRESS_MAX)})} style={{width:64}} /></label>
                <label>Resolve <input type="number" min={RESOLVE_MIN} max={RESOLVE_MAX} value={c.resolve||0} onChange={e=>updateChar(c.id,{resolve:clampInt(e.target.value, RESOLVE_MIN, RESOLVE_MAX)})} style={{width:64}} /></label>
              </div>
              <div style={{marginTop:6}}>
                <strong>Weapons:</strong>
                <div style={{display:'flex',flexDirection:'column',gap:6,marginTop:6}}>
                  {(c.weapons||[]).map(w=> (
                    <div key={w.id} style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                      <div>{w.name} +{w.baseDamage} ({w.damageType})</div>
                      <div><button className="btn" onClick={()=>removeWeapon(c.id,w.id)}>Remove</button></div>
                    </div>
                  ))}
                  <div style={{display:'flex',gap:6,marginTop:6}}>
                    <input placeholder="weapon" value={weaponName} onChange={e=>setWeaponName(e.target.value)} />
                    <input type="number" style={{width:72}} value={weaponDmg} onChange={e=>setWeaponDmg(Number(e.target.value))} />
                    <select value={weaponType} onChange={e=>setWeaponType(e.target.value)}>
                      <option value="physical">physical</option>
                      <option value="energy">energy</option>
                      <option value="acid">acid</option>
                    </select>
                    <button className="btn" onClick={()=>addWeaponTo(c.id)}>Add Wpn</button>
                  </div>
                </div>
              </div>
            </div>
            <div style={{display:'flex',flexDirection:'column',gap:6,marginLeft:12}}>
              <button className="btn" onClick={()=>selectChar(c.id)} aria-label={`Select ${c.name}`}>Select</button>
              <button className="btn" onClick={()=>remove(c.id)}>Remove</button>
            </div>
          </div>
        ))}
      </div>
      )}
    </div>
  )
}
