# `@chess/vue-chess-board`

Переиспользуемый Vue-компонент шахматной доски. Пакет отвечает за отображение
позиции и пользовательское взаимодействие, но не содержит шахматных правил и
не создаёт игровое состояние.

## Контракт

Компонент получает через props состояние `GameState`, выбранную фигуру,
легальные ходы, последний ход, идентификатор короля под шахом и активную тему
фигур. Через события наружу передаются выбор клетки, запрос хода и отмена
превращения. Применение хода остаётся ответственностью приложения или фасада
игры.

```vue
<VueChessBoard
  :state="state"
  :selected-piece-id="selectedPieceId"
  :legal-moves="legalMoves"
  :last-move="lastMove"
  :checked-king-id="checkedKingId"
  :piece-theme="pieceTheme"
  @cell-click="onCellClick"
  @move-request="onMoveRequest"
  @promotion-cancel="onPromotionCancel"
/>
```

Доступны встроенные темы `unicodePieceTheme` и `minimalPieceTheme`. Новая тема
реализует контракт `ChessPieceTheme` и передаётся через `piece-theme`; поэтому
добавление SVG или image-ассетов не требует изменения правил и playground.

Пакет не зависит от `rules-fide`, PGN, сети или конкретного приложения. Для
FIDE-демо используется `apps/fide-playground`, а для других игр компоненту
достаточно предоставить совместимое состояние и список легальных ходов.
