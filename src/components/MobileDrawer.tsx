import React from 'react'

export default function MobileDrawer({ open, onClose }: { open: boolean, onClose: ()=>void }){
  return (
    <div className={`mobile-drawer ${open? 'open': ''}`} role="dialog" aria-hidden={!open}>
      <div className="mobile-drawer-backdrop" onClick={onClose} />
      <div className="mobile-drawer-panel">
        <h4 style={{marginTop:0}}>Navigation</h4>
        <nav style={{display:'flex',flexDirection:'column',gap:8}}>
          <a href="#characters" onClick={onClose}>Characters</a>
          <a href="#roster" onClick={onClose}>Roster</a>
          <a href="#skirmish" onClick={onClose}>Skirmish</a>
          <a href="#dm" onClick={onClose}>DM Panel</a>
          <a href="#sheets" onClick={onClose}>Sheets</a>
        </nav>
      </div>
    </div>
  )
}
