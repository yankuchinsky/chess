<script setup lang="ts">
import { computed } from 'vue'
import { getPositionOf, validateBoard } from '@chess-kernel/core'
import type { GameState, Move } from '@chess-kernel/core'
import { coordinate } from '@chess/vue-chess-board'

const props = defineProps<{
  state: GameState
  selectedPieceId: string | null
  selectedMoves: readonly Move[]
  isInCheck: (player: string) => boolean
}>()
const selectedPiece = computed(() =>
  props.selectedPieceId
    ? props.state.board.pieces.get(props.selectedPieceId)
    : undefined
)
const selectedPosition = computed(() =>
  selectedPiece.value
    ? getPositionOf(props.state.board, selectedPiece.value.id)
    : undefined
)
const problems = computed(() => validateBoard(props.state.board))
const stateJson = computed(() =>
  JSON.stringify(
    props.state,
    (_key, value) =>
      value instanceof Map
        ? Object.fromEntries(value)
        : value instanceof Set
          ? [...value]
          : value,
    2
  )
)
</script>

<template>
  <h2>Диагностика</h2>
  <dl>
    <dt>Партия</dt>
    <dd>{{ state.id }}</dd>
    <dt>Фаза</dt>
    <dd>{{ state.phase }}</dd>
    <dt>Фигур</dt>
    <dd>{{ state.board.pieces.size }}</dd>
    <dt>Выбрано ходов</dt>
    <dd>{{ selectedMoves.length }}</dd>
    <dt>Шах белым</dt>
    <dd>{{ isInCheck('white') ? 'да' : 'нет' }}</dd>
    <dt>Шах чёрным</dt>
    <dd>{{ isInCheck('black') ? 'да' : 'нет' }}</dd>
  </dl>
  <h3>Выбранная фигура</h3>
  <p v-if="selectedPiece">
    <code>{{ selectedPiece.id }}</code> · {{ selectedPiece.owner }} ·
    {{ selectedPiece.type }} ·
    {{
      selectedPosition
        ? coordinate(selectedPosition.coords[0], selectedPosition.coords[1])
        : 'вне доски'
    }}
  </p>
  <p v-else class="muted">Фигура не выбрана.</p>
  <ul v-if="selectedMoves.length" class="debug-list">
    <li v-for="move in selectedMoves" :key="move.id">
      {{ coordinate(move.from.coords[0], move.from.coords[1]) }} →
      {{ coordinate(move.to.coords[0], move.to.coords[1]) }}
    </li>
  </ul>
  <h3>Проверка доски</h3>
  <p v-if="problems.length" class="warning">{{ problems.join('; ') }}</p>
  <p v-else class="ok">Инварианты доски в порядке.</p>
  <details>
    <summary>JSON состояния</summary>
    <pre class="state-json">{{ stateJson }}</pre>
  </details>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  margin: 24px 0 0;
  font-size: 0.9rem;
}
dt {
  color: #8b8175;
}
dd {
  margin: 0;
  font-weight: 700;
}
h3 {
  margin: 28px 0 12px;
}
.muted {
  color: #9c9184;
}
.warning {
  color: #a33a2b;
  font-weight: 700;
}
.ok {
  color: #39734a;
  font-weight: 700;
}
.debug-list {
  max-height: 120px;
  overflow: auto;
  margin: 0;
  padding-left: 22px;
  color: #55483c;
  font:
    0.82rem ui-monospace,
    monospace;
  line-height: 1.6;
}
details {
  margin-top: 16px;
}
summary {
  cursor: pointer;
  color: #6b6258;
}
.state-json {
  max-height: 260px;
  overflow: auto;
  padding: 12px;
  border-radius: 8px;
  background: #2b2520;
  color: #f3e7d2;
  font-size: 0.72rem;
  white-space: pre-wrap;
}
</style>
