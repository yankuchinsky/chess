# Chess game server

Пустой каркас серверного приложения для совместной игры на Fastify. Сейчас он
отвечает JSON на `/health` и содержит подготовленный WebSocket endpoint `/ws`,
но игровой сетевой логики ещё нет.

## Команды

```bash
pnpm --filter chess-game-server typecheck
pnpm --filter chess-game-server build
pnpm --filter chess-game-server dev
```

## План

См. [план разработки](../../docs/planning/network-plan.md).
