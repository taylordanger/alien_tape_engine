 import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'

const rootEl = document.getElementById('root')!
// global error overlay to help surface runtime errors in the page
function showErrorOverlay(msg: string){
	try{
		const el = document.getElementById('error-overlay') || document.createElement('div')
		el.id = 'error-overlay'
		el.style.position = 'fixed'
		el.style.left = '8px'
		el.style.right = '8px'
		el.style.top = '8px'
		el.style.padding = '12px'
		el.style.background = 'rgba(30,0,0,0.9)'
		el.style.color = '#ffb3b3'
		el.style.zIndex = '99999'
		el.style.fontFamily = 'Courier New, monospace'
		el.style.whiteSpace = 'pre-wrap'
		el.textContent = String(msg)
		document.body.appendChild(el)
	}catch(e){ console.error(e) }
}

window.addEventListener('error', (ev)=>{
	showErrorOverlay(ev.error ? (ev.error.stack || ev.error.message) : ev.message)
})
window.addEventListener('unhandledrejection', (ev)=>{
	showErrorOverlay(ev.reason ? (ev.reason.stack || ev.reason) : String(ev))
})

const root = createRoot(rootEl)
try{
	root.render(<App />)
}catch(e){
	const anye: any = e
	showErrorOverlay(anye && (anye.stack || anye.message) || String(e))
	throw e
}
