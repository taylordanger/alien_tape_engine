const { WebSocketServer } = require('ws')

const port = Number(process.env.PORT || 7002)
const wss = new WebSocketServer({ port })

wss.on('connection', (ws) => {
  ws.on('message', (raw) => {
    for (const client of wss.clients) {
      if (client.readyState === 1) {
        client.send(raw)
      }
    }
  })
})

console.log(`[session-server] running on ws://localhost:${port}`)
