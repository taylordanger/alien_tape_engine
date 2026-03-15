import React from 'react'

export default function CharacterCard(props: any){
  const { name, profession, str, agl, wit, emp, health, armor, weapons, stress, resolve } = props
  return (
    <div className="panel char shaved shaved--tl" style={{minWidth:260}} aria-label={`Character ${name}`}>
      <h3 style={{margin:0}}>{name}</h3>
      <div style={{marginTop:6}}><strong>Profession:</strong> {profession || '—'}</div>
      <div style={{display:'flex',gap:8,marginTop:8}}>
        <div><strong>STR</strong>: {str ?? '-'}</div>
        <div><strong>AGL</strong>: {agl ?? '-'}</div>
        <div><strong>WIT</strong>: {wit ?? '-'}</div>
        <div><strong>EMP</strong>: {emp ?? '-'}</div>
      </div>
      <div style={{marginTop:8}}>Health: {health ?? '-' }  Armor: {armor ?? 0}</div>
      <div style={{marginTop:6}}>Stress: {stress ?? 0}  Resolve: {resolve ?? 0}</div>
      <div style={{marginTop:8}}>
        <strong>Weapons</strong>
        <ul style={{marginTop:6}}>
          {(weapons||[]).map((w:any)=>(<li key={w.id}>{w.name} +{w.baseDamage} ({w.damageType})</li>))}
        </ul>
      </div>
    </div>
  )
}
