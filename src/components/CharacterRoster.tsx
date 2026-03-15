import React from 'react'
import CharacterCard from './CharacterCard'

export default function CharacterRoster({ chars, onSelect }: any){
  return (
    <div id="roster" className="panel roster-panel" aria-label="Character Roster">
      <h3>Roster</h3>
      <div style={{display:'flex',flexWrap:'wrap',gap:12}}>
        {(chars||[]).map((c:any)=>(
          <div key={c.id} style={{width:220}}>
            <CharacterCard {...c} />
            <div style={{display:'flex',gap:8,marginTop:8}}>
              <button className="btn" onClick={()=>onSelect && onSelect(c.id)}>Select</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
