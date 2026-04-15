export type TransportStatus = 'connected' | 'disconnected'

export type SessionTransport = {
  mode: 'broadcast' | 'websocket'
  send: (payload: any) => void
  subscribe: (handler: (payload: any) => void) => () => void
  close: () => void
}

function createBroadcastTransport(channelName = 'alien-tape:session:v1'): SessionTransport {
  const ch = new BroadcastChannel(channelName)
  return {
    mode: 'broadcast',
    send(payload: any){
      ch.postMessage(payload)
    },
    subscribe(handler: (payload: any) => void){
      const onMessage = (ev: MessageEvent<any>) => handler(ev.data)
      ch.addEventListener('message', onMessage as any)
      return ()=> ch.removeEventListener('message', onMessage as any)
    },
    close(){
      ch.close()
    }
  }
}

function createWebSocketTransport(url: string): SessionTransport {
  const ws = new WebSocket(url)
  const handlers = new Set<(payload: any) => void>()

  ws.onmessage = (ev)=>{
    try{
      const data = JSON.parse(String(ev.data || '{}'))
      handlers.forEach(h=>h(data))
    }catch(_e){}
  }

  return {
    mode: 'websocket',
    send(payload: any){
      const data = JSON.stringify(payload)
      if(ws.readyState === WebSocket.OPEN) ws.send(data)
      else {
        const sendWhenReady = ()=>{
          if(ws.readyState === WebSocket.OPEN) ws.send(data)
        }
        ws.addEventListener('open', sendWhenReady, { once: true })
      }
    },
    subscribe(handler: (payload: any) => void){
      handlers.add(handler)
      return ()=> handlers.delete(handler)
    },
    close(){
      try{ ws.close() }catch(_e){}
    }
  }
}

export function createSessionTransport(websocketUrl?: string): SessionTransport {
  if(websocketUrl && websocketUrl.trim()) return createWebSocketTransport(websocketUrl.trim())
  return createBroadcastTransport()
}
