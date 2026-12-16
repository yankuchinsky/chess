# `src/core` — примитивы

Нижний слой. Ничего не импортирует, кроме самого себя.

## Файлы

| Файл | Содержимое |
|---|---|
| [`types.ts`](./types.ts) | `EntityId`, `PlayerId`, `PieceType`, `Coordinate`, `Position`, `createPosition`, `positionsEqual`, сериализация позиции |
| [`piece.ts`](./piece.ts) | `Piece = { id, type, owner }`, `createPiece`, `transformPiece` |
| [`direction.ts`](./direction.ts) | `Direction`, `createDirection`, `applyDirection`, `directionsEqual`, `reverseDirection` |
| [`pattern.ts`](./pattern.ts) | `MovementPattern`, `DirectionSpec`, `MovementCondition`, `PieceDefinition` |
| [`ruleset.ts`](./ruleset.ts) | Контракт `RuleSet`, `MoveEffect`, `sameMove`, `isMoveAvailable` |

## Что важно

- **`Piece` не содержит позиции.** Где стоит фигура — знает только `Board` ([`../space/board.ts`](../space/board.ts)). Это позволяет одной и той же фигуре быть на доске, «в руке» или вне игры, не меняя тип.
- **`PieceType` — просто строка.** Ядро не знает, что `'knight'` ходит буквой Г. Это знание принадлежит правилам.
- **`positionsEqual` и `serializePosition` живут здесь**, потому что нужны всем слоям выше; дублировать их нельзя — сравнение позиций должно быть одним.
- **`RuleSet` описывает игру, а не движок.** Ядро вызывает его методы, но не знает ни одной реализации.

## Направление зависимостей

`core/` не импортирует ничего из `space/`, `state/`, `movement/`. Если появится такой импорт — это ошибка проектирования, а не стилистическая мелочь.
