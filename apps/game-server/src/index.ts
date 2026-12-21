import Fastify from 'fastify'
import websocket from '@fastify/websocket'

const port = Number(process.env.PORT ?? 3000)
const app = Fastify({ logger: true })

await app.register(websocket)

app.get('/health', async () => ({
  service: 'chess-game-server',
  status: 'empty'
}))

app.get('/ws', { websocket: true }, (_socket, _request) => {
  // WebSocket protocol will be added with the first room vertical slice.
})

try {
  await app.listen({ port, host: '0.0.0.0' })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}
