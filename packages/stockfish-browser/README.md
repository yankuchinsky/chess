# `@chess/stockfish-browser`

Браузерный адаптер Stockfish через UCI и Web Worker. Пакет не содержит саму
WASM-сборку движка: приложение передаёт готовый Worker через
`StockfishClientOptions`. Это позволяет отдельно выбирать версию Stockfish,
одно- или многопоточную сборку и способ доставки ассетов.

```ts
const engine = new StockfishClient({ worker })
await engine.start()

const lines = await engine.analyze({
  fen,
  depth: 18,
  multipv: 2,
  onInfo: info => console.log(info)
})

engine.dispose()
```

Клиент возвращает линии анализа с оценкой `cp` или `mate` и последовательностью
UCI-ходов. Он не применяет ходы и не знает о `FideGame`; преобразование FEN и
UCI-ходов в модель конкретной игры остаётся на уровне приложения.

## Границы

- Stockfish WASM и его лицензированные ассеты подключаются приложением.
- Анализ работает в Worker и не должен блокировать UI.
- `rules-fide` и `chess-kernel` не зависят от движка.
- Для многопоточной WASM-сборки хост должен настроить COOP/COEP-заголовки.

Подробный план находится в [`docs/planning/stockfish-browser-plan.md`](../../docs/planning/stockfish-browser-plan.md).
