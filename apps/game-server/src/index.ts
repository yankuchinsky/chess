import { createServer } from 'node:http'

const port = Number(process.env.PORT ?? 3000)

const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'application/json' })
  response.end(JSON.stringify({ service: 'chess-game-server', status: 'empty' }))
})

server.listen(port, () => {
  console.log(`Chess game server listening on http://localhost:${port}`)
})
