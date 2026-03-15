const PREFIX = 'alien-tape:'

export function save(key: string, value: any){
  try{ localStorage.setItem(PREFIX+key, JSON.stringify(value)) }catch(e){}
}

export function load(key: string, fallback: any = null){
  try{ const v = localStorage.getItem(PREFIX+key); return v ? JSON.parse(v) : fallback }catch(e){ return fallback }
}

export function clearAll(){
  try{ Object.keys(localStorage).forEach(k=>{ if(k.startsWith(PREFIX)) localStorage.removeItem(k) }) }catch(e){}
}
