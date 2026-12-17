<script setup lang="ts">
import { computed } from 'vue'
import { createPosition, getPieceAt } from '@chess-kernel/core'
import type { GameState, Move } from '@chess-kernel/core'
import { coordinate, PIECE_GLYPHS } from '../chess/pieces'

const props = defineProps<{
  state: GameState
  selectedPieceId: string | null
  legalMoves: readonly Move[]
  showCoordinates: boolean
  useUnicode: boolean
}>()
const emit = defineEmits<{ 'cell-click': [file: number, rank: number] }>()
const cells = computed(() =>
  Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: 8 }, (_, file) => createPosition(file, 7 - row))
  ).flat()
)
const pieceAt = (file: number, rank: number) =>
  getPieceAt(props.state.board, createPosition(file, rank))
const isSelected = (file: number, rank: number) =>
  pieceAt(file, rank)?.id === props.selectedPieceId
const isTarget = (file: number, rank: number) =>
  props.legalMoves.some(
    (move) => move.to.coords[0] === file && move.to.coords[1] === rank
  )
</script>

<template>
  <div class="board" aria-label="Шахматная доска">
    <button
      v-for="cell in cells"
      :key="coordinate(cell.coords[0], cell.coords[1])"
      class="cell"
      :class="{
        light: (cell.coords[0] + cell.coords[1]) % 2 === 0,
        dark: (cell.coords[0] + cell.coords[1]) % 2 !== 0,
        selected: isSelected(cell.coords[0], cell.coords[1]),
        target: isTarget(cell.coords[0], cell.coords[1]),
      }"
      type="button"
      :aria-label="coordinate(cell.coords[0], cell.coords[1])"
      @click="emit('cell-click', cell.coords[0], cell.coords[1])"
    >
      <span v-if="pieceAt(cell.coords[0], cell.coords[1])" class="piece">{{
        props.useUnicode ? PIECE_GLYPHS[
          `${pieceAt(cell.coords[0], cell.coords[1])?.owner}:${pieceAt(cell.coords[0], cell.coords[1])?.type}`
        ] : pieceAt(cell.coords[0], cell.coords[1])?.type.slice(0, 1).toUpperCase()
      }}</span>
      <span
        v-if="isTarget(cell.coords[0], cell.coords[1])"
        class="target-dot"
      />
      <span v-if="props.showCoordinates && cell.coords[0] === 0" class="rank-label">{{ cell.coords[1] + 1 }}</span>
      <span v-if="props.showCoordinates && cell.coords[1] === 0" class="file-label">{{ coordinate(cell.coords[0], cell.coords[1]).slice(0, 1) }}</span>
    </button>
  </div>
</template>

<style scoped>
.board {
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  aspect-ratio: 1;
  overflow: hidden;
  border: 8px solid #4a3524;
  border-radius: 12px;
  box-shadow: 0 20px 60px #5e43202a;
}
.cell {
  position: relative;
  display: grid;
  place-items: center;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
  padding: 0;
  border: 0;
  cursor: pointer;
}
.light {
  background: #f1dfbb;
}
.dark {
  background: #a96f43;
}
.selected {
  box-shadow: inset 0 0 0 5px #e6b84a;
}
.target {
  box-shadow: inset 0 0 0 4px #d48737;
}
.piece {
  position: relative;
  z-index: 1;
  max-width: 90%;
  max-height: 90%;
  font-family: Georgia, serif;
  font-size: clamp(1.5rem, 8vw, 5rem);
  line-height: 1;
  text-shadow: 1px 2px 0 #0002;
}
.target-dot {
  position: absolute;
  width: 18%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #5b3b26aa;
}
.rank-label, .file-label { position: absolute; z-index: 2; color: #4a3524aa; font: 700 .7rem ui-monospace, monospace; }
.rank-label { top: 4px; left: 5px; }
.file-label { right: 5px; bottom: 3px; }
</style>
