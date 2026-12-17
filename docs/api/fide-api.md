# FIDE API

Публичный API пакета `@chess-kernel/rules-fide` разделён на два уровня:

- `FideGame` — фасад для приложений и UI;
- `FideChessRuleSet` — реализация правил для интеграций и тестов.

## `FideGame`

`FideGame` владеет текущим состоянием и переходами игры. Клиент не должен
вызывать `playMove`, `applyEffect` или другие низкоуровневые переходы ядра
напрямую.

Основные свойства: `state`, `legalMoves`, `canUndo`, `rules`, `gameId`,
`players` и `topology`.

Основные методы:

- `play(move)` — применяет только легальный ход и возвращает `MoveOutcome`;
- `movesForPiece(pieceId)` и `isInCheck(player)` — запросы состояния;
- `undo()` и `restart()` — управление историей игры;
- `toFen()` / `loadFen(fen)` — экспорт и импорт FEN;
- `serialize()` / `loadSerialized(serialized)` — полный round-trip состояния.

Отклонённый ход не меняет `state`, историю снимков и возможность `undo`.
`loadFen`, `loadSerialized` и `restart` начинают новую историю снимков.

## `FideChessRuleSet`

Реализует контракт ядра `RuleSet` и добавляет FIDE-операции: проверку шаха,
мата, пата и недостатка материала, FEN, канонический ключ позиции, повторения
и детекторы 50/75 ходов.

Методы повторений и 50/75 ходов только сообщают состояние. Решение внешней
политики о claim/automatic draw не является обязанностью ruleset.

## Metadata

`FideStateMetadata` содержит `castlingRights`, `enPassantTarget`,
`halfmoveClock`, `fullmoveNumber` и `positionHistory`.

`FideMoveMetadata` содержит `kind` (`normal`, `castle`, `en-passant` или
`promotion`), а также `side`, `promotion` и `capturedPieceId`, если они нужны
для конкретного хода.

Metadata является частью проверяемого перехода. Подмена metadata не должна
позволять применить ход, который не соответствует текущей позиции.
