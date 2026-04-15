export function generateSessionCode(length = 6): string {
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  let out = ''
  for(let i = 0; i < length; i++) out += chars[Math.floor(Math.random() * chars.length)]
  return out
}

export function normalizeSessionCode(raw: string): string {
  return (raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
}

export function getOrCreateClientId(): string {
  const key = 'alien-tape:clientId'
  try{
    const existing = localStorage.getItem(key)
    if(existing) return existing
    const next = Math.random().toString(36).slice(2, 10)
    localStorage.setItem(key, next)
    return next
  }catch(_e){
    return Math.random().toString(36).slice(2, 10)
  }
}
