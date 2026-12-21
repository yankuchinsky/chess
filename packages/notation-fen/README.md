# `@chess-kernel/notation-fen`

Независимый парсер и форматтер шести полей FEN. Пакет не создаёт `GameState` и
не знает о конкретных типах фигур: адаптация FEN к FIDE-позиции остаётся в
`rules-fide`.

```ts
const document = parseFen(fen)
const restored = formatFen(document)
```
