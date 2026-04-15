import React from 'react'

export default function CharacterCard(props: any){
  const { name, profession, str, agl, wit, emp, health, armor, weapons, stress, resolve, portrait } = props
  const portraitSrc = portrait || ''
  return (
    <div className="panel"  aria-label={`Character ${name}`}>
      <div style={{marginBottom:8,padding:6,background:'linear-gradient(180deg, rgba(16,22,24,0.95), rgba(6,8,10,0.95))',border:'1px solid rgba(190,255,220,0.2)'}}>
        {portraitSrc ? (
          <img
            src={portraitSrc}
            alt={`${name || 'Character'} portrait`}
            style={{width:'100%',height:360,objectFit:'contain',display:'block',background:'linear-gradient(180deg, #666 0%, #3f4448 48%, #2a2d31 100%)',border:'1px solid rgba(180,255,200,0.22)',boxShadow:'0 8px 22px rgba(0,0,0,0.5)',filter:'contrast(1.08) saturate(0.92)'}}
          />
        ) : (
          <div style={{width:'100%',height:360,display:'flex',alignItems:'center',justifyContent:'center',background:'linear-gradient(180deg, #666 0%, #3f4448 48%, #2a2d31 100%)',border:'1px solid rgba(180,255,200,0.22)',color:'#d6ece7',fontSize:13,letterSpacing:1}}>
            NO PORTRAIT SELECTED
          </div>
        )}
        <div style={{fontSize:11,marginTop:6,color:'#a7d8cb',letterSpacing:1}}>CREW DOSSIER IMAGE // ANALOG ARCHIVE</div>
      </div>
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
