<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { createPosition, getPieceAt } from '@chess-kernel/core'
import type { GameState, Move } from '@chess-kernel/core'
import { coordinate } from './chess/pieces'
import { unicodeTheme } from './themes/unicode'
import type { ChessPieceTheme } from './themes/types'
import PromotionDialog from './PromotionDialog.vue'

const props = defineProps<{
  state: GameState
  selectedPieceId: string | null
  legalMoves: readonly Move[]
  lastMove?: Move
  checkedKingId?: string
  pieceTheme?: ChessPieceTheme
  showCoordinates?: boolean
  useUnicode?: boolean
}>()

const emit = defineEmits<{
  'cell-click': [file: number, rank: number]
  'cell-drop': [file: number, rank: number]
  'move-request': [move: Move]
}>()

const boardElement = ref<HTMLElement>()
const draggingPieceId = ref<string | null>(null)
const dragFile = ref<number | null>(null)
const dragRank = ref<number | null>(null)
const dragMoved = ref(false)
const dragX = ref(0)
const dragY = ref(0)
const suppressClick = ref(false)
const promotionMoves = ref<readonly Move[]>([])
const cells = computed(() =>
  Array.from({ length: 8 }, (_, row) =>
    Array.from({ length: 8 }, (_, file) => createPosition(file, 7 - row))
  ).flat()
)
const dragPiece = computed(() =>
  draggingPieceId.value
    ? props.state.board.pieces.get(draggingPieceId.value)
    : undefined
)
const activeTheme = computed(() => props.pieceTheme ?? unicodeTheme)
const promotionOwner = computed(() => {
  const move = promotionMoves.value[0]
  return move ? props.state.board.pieces.get(move.pieceId)?.owner ?? 'white' : 'white'
})
const pieceAt = (file: number, rank: number) =>
  getPieceAt(props.state.board, createPosition(file, rank))
const isSelected = (file: number, rank: number) =>
  pieceAt(file, rank)?.id === props.selectedPieceId
const isTarget = (file: number, rank: number) =>
  props.legalMoves.some(
    (move) => move.to.coords[0] === file && move.to.coords[1] === rank
  )
const isCaptureTarget = (file: number, rank: number) => {
  const move = props.legalMoves.find(
    (candidate) =>
      candidate.to.coords[0] === file && candidate.to.coords[1] === rank
  )
  return Boolean(
    move &&
    (pieceAt(file, rank) ||
      (move.metadata as { kind?: string } | undefined)?.kind === 'en-passant')
  )
}
const isLastMove = (file: number, rank: number) =>
  Boolean(
    props.lastMove &&
    [props.lastMove.from, props.lastMove.to].some(
      (position) => position.coords[0] === file && position.coords[1] === rank
    )
  )
const isCheckedKing = (file: number, rank: number) =>
  Boolean(props.checkedKingId) &&
  pieceAt(file, rank)?.id === props.checkedKingId
const isDragging = (file: number, rank: number) =>
  pieceAt(file, rank)?.id === draggingPieceId.value

function cellFromPointer(event: PointerEvent) {
  const rect = boardElement.value?.getBoundingClientRect()
  if (!rect) return undefined
  const file = Math.floor(((event.clientX - rect.left) / rect.width) * 8)
  const row = Math.floor(((event.clientY - rect.top) / rect.height) * 8)
  return file >= 0 && file < 8 && row >= 0 && row < 8
    ? { file, rank: 7 - row }
    : undefined
}

function startDrag(event: PointerEvent, file: number, rank: number) {
  const piece = pieceAt(file, rank)
  if (!piece || piece.owner !== props.state.currentPlayer) return
  emit('cell-click', file, rank)
  draggingPieceId.value = piece.id
  dragFile.value = file
  dragRank.value = rank
  dragMoved.value = false
  dragX.value = event.clientX
  dragY.value = event.clientY
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  if (!draggingPieceId.value) return
  if (Math.abs(event.movementX) + Math.abs(event.movementY) > 3)
    dragMoved.value = true
  dragX.value = event.clientX
  dragY.value = event.clientY
  const target = cellFromPointer(event)
  dragFile.value = target?.file ?? null
  dragRank.value = target?.rank ?? null
}

function finishDrag(event: PointerEvent) {
  if (!draggingPieceId.value) return
  const target = cellFromPointer(event)
  if (dragMoved.value && target) interactWithCell(target.file, target.rank)
  suppressClick.value = dragMoved.value
  draggingPieceId.value = null
  dragFile.value = null
  dragRank.value = null
  dragMoved.value = false
}

function cancelDrag() {
  draggingPieceId.value = null
  dragFile.value = null
  dragRank.value = null
  dragMoved.value = false
}

function clickCell(file: number, rank: number) {
  if (suppressClick.value) {
    suppressClick.value = false
    return
  }
  interactWithCell(file, rank)
}

function interactWithCell(file: number, rank: number) {
  const moves = props.legalMoves.filter((move) => move.to.coords[0] === file && move.to.coords[1] === rank)
  if (moves.length > 1) {
    promotionMoves.value = moves
    return
  }
  if (moves.length === 1) {
    emit('move-request', moves[0])
    return
  }
  emit('cell-click', file, rank)
}

function selectPromotion(move: Move) {
  promotionMoves.value = []
  emit('move-request', move)
}

function cancelPromotion() {
  promotionMoves.value = []
}

function handlePromotionKey(event: KeyboardEvent) {
  if (event.key === 'Escape' && promotionMoves.value.length) cancelPromotion()
}

onMounted(() => window.addEventListener('keydown', handlePromotionKey))
onBeforeUnmount(() => window.removeEventListener('keydown', handlePromotionKey))
</script>

<template>
  <div ref="boardElement" class="board" aria-label="Шахматная доска">
    <button
      v-for="cell in cells"
      :key="coordinate(cell.coords[0], cell.coords[1])"
      class="cell"
      :class="{
        light: (cell.coords[0] + cell.coords[1]) % 2 === 0,
        dark: (cell.coords[0] + cell.coords[1]) % 2 !== 0,
        selected: isSelected(cell.coords[0], cell.coords[1]),
        target: isTarget(cell.coords[0], cell.coords[1]),
        capture: isCaptureTarget(cell.coords[0], cell.coords[1]),
        last: isLastMove(cell.coords[0], cell.coords[1]),
        'in-check': isCheckedKing(cell.coords[0], cell.coords[1]),
        dragging: isDragging(cell.coords[0], cell.coords[1]),
      }"
      type="button"
      :aria-label="coordinate(cell.coords[0], cell.coords[1])"
      @pointerdown="startDrag($event, cell.coords[0], cell.coords[1])"
      @pointermove="moveDrag"
      @pointerup="finishDrag"
      @pointercancel="cancelDrag"
      @click="clickCell(cell.coords[0], cell.coords[1])"
    >
      <span v-if="pieceAt(cell.coords[0], cell.coords[1])" class="piece">{{ activeTheme.pieces[`${pieceAt(cell.coords[0], cell.coords[1])?.owner}:${pieceAt(cell.coords[0], cell.coords[1])?.type}`] }}</span>
      <span
        v-if="isTarget(cell.coords[0], cell.coords[1])"
        class="target-dot"
      />
      <span
        v-if="props.showCoordinates !== false && cell.coords[0] === 0"
        class="rank-label"
        >{{ cell.coords[1] + 1 }}</span
      >
      <span
        v-if="props.showCoordinates !== false && cell.coords[1] === 0"
        class="file-label"
        >{{ coordinate(cell.coords[0], cell.coords[1]).slice(0, 1) }}</span
      >
    </button>
    <span
      v-if="dragPiece"
      class="drag-ghost"
      :style="{ left: `${dragX}px`, top: `${dragY}px` }"
      >{{ activeTheme.pieces[`${dragPiece.owner}:${dragPiece.type}`] }}</span
    >
    <PromotionDialog v-if="promotionMoves.length" :moves="promotionMoves" :theme="activeTheme" :owner="promotionOwner" @select="selectPromotion" @cancel="cancelPromotion" />
  </div>
</template>

<style scoped>
.board {
  --light-square: #f0d9b5;
  --dark-square: #b58863;
  --accent: #e7b84b;
  width: min(100%, 720px);
  max-width: 720px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(8, minmax(0, 1fr));
  grid-template-rows: repeat(8, minmax(0, 1fr));
  aspect-ratio: 1;
  overflow: hidden;
  border: 8px solid #4a3524;
  border-radius: 12px;
  box-shadow: 0 20px 60px #5e43202a;
  touch-action: none;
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
.cell:focus-visible {
  z-index: 3;
  outline: 3px solid #fff;
  outline-offset: -5px;
}
.light {
  background: var(--light-square);
}
.dark {
  background: var(--dark-square);
}
.selected {
  box-shadow:
    inset 0 0 0 3px var(--accent),
    inset 0 0 18px #e7b84b55;
}
.target,
.capture {
  box-shadow: none !important;
}
.last {
  background-image: linear-gradient(#e7b84b55, #e7b84b55);
}
.in-check {
  box-shadow: inset 0 0 20px #d33f3566;
}
.piece {
  position: relative;
  z-index: 1;
  display: grid;
  width: 88%;
  height: 88%;
  place-items: center;
  max-width: 100%;
  max-height: 100%;
  font-family: Georgia, serif;
  font-size: clamp(1.5rem, 8vw, 5rem);
  line-height: 1;
  text-shadow: 1px 2px 0 #0002;
}
.dragging .piece {
  opacity: 0;
}
.target-dot {
  position: absolute;
  width: 18%;
  aspect-ratio: 1;
  border-radius: 50%;
  background: #5b3b26aa;
}
.capture .target-dot {
  width: 25%;
  background: #c34f43cc;
}
.drag-ghost {
  position: fixed;
  z-index: 20;
  pointer-events: none;
  transform: translate(-50%, -50%);
  font-family: Georgia, serif;
  font-size: clamp(2.5rem, 10vw, 6rem);
  line-height: 1;
  text-shadow:
    1px 2px 0 #0004,
    0 8px 18px #0004;
}
.rank-label,
.file-label {
  position: absolute;
  z-index: 2;
  color: #4a3524aa;
  font:
    700 0.7rem ui-monospace,
    monospace;
}
.rank-label {
  top: 4px;
  left: 5px;
}
.file-label {
  right: 5px;
  bottom: 3px;
}
</style>
