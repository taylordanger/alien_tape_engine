import React from 'react'

export default function TerminalUI({ title, children, onOpenNav, isNavOpen }: { title: string, children: React.ReactNode, onOpenNav?: ()=>void, isNavOpen?: boolean }){
  return (
    <div className="terminal-root">
      <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
        <div className="terminal-header">{title}</div>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          {/* hamburger for small screens */}
          <button aria-label="Open navigation" className="btn" style={{display:'inline-flex',alignItems:'center',padding:'8px 10px'}} onClick={onOpenNav}>{isNavOpen? 'Close' : 'Menu'}</button>
        </div>
      </div>
      <div role="status" aria-live="polite" className="sr-only" id="terminal-status" />
      <div className="terminal-body">{children}</div>
    </div>
  )
}
