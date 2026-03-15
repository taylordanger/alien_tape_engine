import React, { useEffect, useState } from 'react'
import { save, load } from '../lib/persist'

type Weapon = { id: string, name: string, baseDamage: number, damageType: string }
type Character = { id: string, name: string, profession: string, str:number, agl:number, wit:number, emp:number, health:number, armor?: number, weapons?: Weapon[] }

export default function CharacterManager({ chars: externalChars, setChars: setExternalChars, selectedCharId, setSelectedCharId }: any){
  const [chars, setChars] = useExternalOrLocal(externalChars, setExternalChars)
  const [name, setName] = useState('')
  const [profession, setProfession] = useState('')
  const [weaponName, setWeaponName] = useState('')
  const [weaponDmg, setWeaponDmg] = useState(1)
  const [weaponType, setWeaponType] = useState('physical')

  useEffect(()=>{ save('characters', chars) }, [chars])

  // helper to support external state or local state
  function useExternalOrLocal(eChars:any, eSetter:any){
    const [localChars, setLocalChars] = React.useState<Character[]>([])
    useEffect(()=>{ try{ const s = localStorage.getItem('alien-tape:characters'); if(s) setLocalChars(JSON.parse(s)) }catch(e){} }, [])
    useEffect(()=>{ try{ localStorage.setItem('alien-tape:characters', JSON.stringify(eChars || localChars)) }catch(e){} }, [eChars, localChars])
    return eChars ? [eChars, eSetter] : [localChars, setLocalChars]
  }

  function add(){
    if(!name) return
    const id = Math.random().toString(36).slice(2,9)
    const c: Character = { id, name, profession, str:1, agl:1, wit:1, emp:1, health:10, armor:0, weapons: [], stress:0, resolve:0 }
    setChars(cs => [...cs, c])
    setName(''); setProfession('')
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

  function remove(id:string){ setChars(cs=>cs.filter(c=>c.id!==id)) }

  function selectChar(id:string){
    try{
      if(setSelectedCharId) setSelectedCharId(id)
      else localStorage.setItem('alien-tape:selectedChar', id)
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
        <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} />
        <input placeholder="Profession" value={profession} onChange={e=>setProfession(e.target.value)} />
        <button className="btn" onClick={add}>Add</button>
      </div>
      <div style={{marginTop:8}}>
        {chars.map((c, idx)=> (
          <div key={c.id} draggable onDragStart={(e)=>onDragStart(e, idx)} onDragOver={onDragOver} onDrop={(e)=>onDrop(e, idx)} style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',padding:'6px 0'}}>
            <div style={{flex:1}}>
              <div style={{display:'flex',gap:8,alignItems:'center'}}>
                <input value={c.name} onChange={e=>updateChar(c.id,{name:e.target.value})} style={{fontWeight:700}} />
                <input value={c.profession} onChange={e=>updateChar(c.id,{profession:e.target.value})} />
                <div style={{marginLeft:8}}><small>HP: <input type="number" value={c.health} onChange={e=>updateChar(c.id,{health:Number(e.target.value)})} style={{width:64}} /></small></div>
                <div><small>ARM: <input type="number" value={c.armor||0} onChange={e=>updateChar(c.id,{armor:Number(e.target.value)})} style={{width:64}} /></small></div>
              </div>
              <div style={{display:'flex',gap:8,marginTop:8}}>
                <label>STR <input type="number" value={c.str} onChange={e=>updateChar(c.id,{str:Number(e.target.value)})} style={{width:56}} /></label>
                <label>AGL <input type="number" value={c.agl} onChange={e=>updateChar(c.id,{agl:Number(e.target.value)})} style={{width:56}} /></label>
                <label>WIT <input type="number" value={c.wit} onChange={e=>updateChar(c.id,{wit:Number(e.target.value)})} style={{width:56}} /></label>
                <label>EMP <input type="number" value={c.emp} onChange={e=>updateChar(c.id,{emp:Number(e.target.value)})} style={{width:56}} /></label>
              </div>
              <div style={{display:'flex',gap:8,marginTop:6}}>
                <label>Stress <input type="number" value={c.stress||0} onChange={e=>updateChar(c.id,{stress:Number(e.target.value)})} style={{width:64}} /></label>
                <label>Resolve <input type="number" value={c.resolve||0} onChange={e=>updateChar(c.id,{resolve:Number(e.target.value)})} style={{width:64}} /></label>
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
    </div>
  )
}
