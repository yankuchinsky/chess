<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue'
import { createPosition, getPieceAt } from '@chess-kernel/core'
import type { GameState, Move } from '@chess-kernel/core'
import { minimalTheme, unicodeTheme, VueChessBoard as ChessBoard } from '@chess/vue-chess-board'
import DebugPanel from './components/DebugPanel.vue'
import FenControls from './components/FenControls.vue'
import GameStatus from './components/GameStatus.vue'
import MoveHistory from './components/MoveHistory.vue'
import TestPositions from './components/TestPositions.vue'
import { useFideGame } from './game/useFideGame'

const { game, state, play, undo: undoGame, restart, loadFen, loadPgn, exportPgnText } = useFideGame()
const selectedPieceId = shallowRef<string | null>(null)
const fenInput = ref(game.toFen())
const fenError = ref('')
const pgnText = ref('')
const pgnError = ref('')
const showCoordinates = ref(true)
const pieceTheme = shallowRef(unicodeTheme)
const showDebug = ref(true)
const copyMessage = ref('')
const selectedMoves = computed(() =>
  selectedPieceId.value ? game.movesForPiece(selectedPieceId.value) : []
)
const currentPlayerInCheck = computed(() =>
  game.isInCheck(state.value.currentPlayer)
)
const lastMove = computed(() => state.value.moveHistory[state.value.moveHistory.length - 1])
const checkedKingId = computed(() => {
  if (!currentPlayerInCheck.value) return undefined
  return [...state.value.board.pieces.values()].find(
    (piece) => piece.owner === state.value.currentPlayer && piece.type === 'king'
  )?.id
})
const resultText = computed(() => {
  const result = state.value.result
  if (!result) return ''
  return 'winner' in result
    ? `Мат: ${result.winner} победил`
    : `Ничья: ${result.reason}`
})
const currentFen = computed(() => {
  state.value
  return game.toFen()
})
const stateJson = computed(() => JSON.stringify(state.value, (_key, value) => value instanceof Map ? Object.fromEntries(value) : value instanceof Set ? [...value] : value, 2))
const pieceAt = (file: number, rank: number) =>
  getPieceAt(state.value.board, createPosition(file, rank))
const isInCheck = (player: string) => game.isInCheck(player)

function clickCell(file: number, rank: number) {
  if (state.value.phase === 'finished') return
  const piece = pieceAt(file, rank)
  const targetMoves = selectedMoves.value.filter(
    (move) => move.to.coords[0] === file && move.to.coords[1] === rank
  )
  let targetMove: Move | undefined = targetMoves[0]
  if (targetMoves.length > 1) {
    const choice = (
      window.prompt(
        'Превращение: q — ферзь, r — ладья, b — слон, n — конь',
        'q'
      ) ?? 'q'
    ).toLowerCase()
    const types: Record<string, string> = {
      q: 'queen',
      r: 'rook',
      b: 'bishop',
      n: 'knight',
    }
    targetMove = targetMoves.find(
      (move) =>
        (move.metadata as { promotion?: string } | undefined)?.promotion ===
        types[choice]
    )
  }
  if (targetMove) {
    play(targetMove)
    selectedPieceId.value = null
    fenInput.value = currentFen.value
    return
  }
  selectedPieceId.value =
    piece?.owner === state.value.currentPlayer ? piece.id : null
}

function dropCell(file: number, rank: number) {
  clickCell(file, rank)
}

function undo() {
  if (undoGame()) {
    selectedPieceId.value = null
    fenInput.value = currentFen.value
  }
}
function reset() {
  restart()
  selectedPieceId.value = null
  fenInput.value = currentFen.value
  fenError.value = ''
}
function loadPosition() {
  try {
    loadFen(fenInput.value)
    selectedPieceId.value = null
    fenError.value = ''
  } catch (error) {
    fenError.value =
      error instanceof Error ? error.message : 'Не удалось загрузить FEN'
  }
}
function useCurrentFen() {
  fenInput.value = currentFen.value
  fenError.value = ''
}

function exportPgn() {
  try {
    pgnText.value = exportPgnText()
    pgnError.value = ''
  } catch (error) {
    pgnError.value = error instanceof Error ? error.message : 'Не удалось экспортировать PGN'
  }
}

function importPgn() {
  try {
    loadPgn(pgnText.value)
    pgnError.value = ''
    selectedPieceId.value = null
    fenInput.value = currentFen.value
  } catch (error) {
    pgnError.value = error instanceof Error ? error.message : 'Не удалось импортировать PGN'
  }
}

function loadTestPosition(fen: string) {
  fenInput.value = fen
  loadPosition()
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value)
    copyMessage.value = `${label} скопирован`
    window.setTimeout(() => { copyMessage.value = '' }, 1800)
  } catch { copyMessage.value = 'Не удалось скопировать' }
}

function handleShortcut(event: KeyboardEvent) {
  if (!(event.ctrlKey || event.metaKey) || !event.altKey) return
  if (event.key.toLowerCase() === 'r') { event.preventDefault(); reset() }
  if (event.key.toLowerCase() === 'z') { event.preventDefault(); undo() }
}

function togglePieceTheme() {
  pieceTheme.value = pieceTheme.value.id === unicodeTheme.id ? minimalTheme : unicodeTheme
}

window.addEventListener('keydown', handleShortcut)
</script>

<template>
  <main class="shell">
    <header class="header">
      <div>
        <p class="eyebrow">Visual rules playground</p>
        <h1>FIDE Playground</h1>
        <GameStatus
          :state="state"
          :result-text="resultText"
          :current-player-in-check="currentPlayerInCheck"
          :legal-moves-count="game.legalMoves.length"
        />
      </div>
      <div class="actions">
        <button class="button" type="button" @click="showCoordinates = !showCoordinates">Координаты: {{ showCoordinates ? 'вкл' : 'выкл' }}</button>
        <button class="button" type="button" @click="togglePieceTheme">Фигуры: {{ pieceTheme.name }}</button>
        <button class="button" type="button" @click="showDebug = !showDebug">Debug: {{ showDebug ? 'вкл' : 'выкл' }}</button>
        <button
          class="button"
          type="button"
          :disabled="!game.canUndo"
          @click="undo"
        >
          Отменить ход</button
        ><button class="button" type="button" @click="reset">
          Новая партия
        </button>
      </div>
    </header>
    <section class="game-layout">
      <ChessBoard
        :state="state"
        :selected-piece-id="selectedPieceId"
        :legal-moves="selectedMoves"
        :last-move="lastMove"
        :checked-king-id="checkedKingId"
        :show-coordinates="showCoordinates"
        :piece-theme="pieceTheme"
        @cell-click="clickCell"
        @cell-drop="dropCell"
      />
      <aside v-if="showDebug" class="panel">
        <DebugPanel
          :state="state"
          :selected-piece-id="selectedPieceId"
          :selected-moves="selectedMoves"
          :is-in-check="isInCheck"
        /><MoveHistory :moves="state.moveHistory" /><FenControls
          v-model="fenInput"
          :current-fen="currentFen"
          :error="fenError"
          @load="loadPosition"
          @current="useCurrentFen"
        />
        <h3>PGN</h3>
        <textarea v-model="pgnText" class="pgn-input" aria-label="PGN game" placeholder="Вставьте PGN основной линии" />
        <div class="copy-actions"><button class="small-button" type="button" @click="importPgn">Загрузить PGN</button><button class="small-button" type="button" @click="exportPgn">Экспортировать</button></div>
        <p v-if="pgnError" class="warning">{{ pgnError }}</p>
        <TestPositions @load="loadTestPosition" />
        <div class="copy-actions"><button class="small-button" type="button" @click="copyText(currentFen, 'FEN')">Копировать FEN</button><button class="small-button" type="button" @click="copyText(stateJson, 'JSON')">Копировать JSON</button></div>
        <p v-if="copyMessage" class="copy-message">{{ copyMessage }}</p>
      </aside>
    </section>
  </main>
</template>

<style>
:root {
  color: #202124;
  background: #f5f1e8;
  font-family: Inter, ui-sans-serif, system-ui, sans-serif;
}
* {
  box-sizing: border-box;
}
body {
  margin: 0;
  min-width: 320px;
}
button {
  font: inherit;
}
.shell {
  width: min(1120px, calc(100% - 32px));
  margin: 0 auto;
  padding: 48px 0;
}
.header {
  display: flex;
  align-items: end;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 32px;
}
.eyebrow {
  margin: 0 0 10px;
  color: #8a5a31;
  font-size: 0.75rem;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
}
h1 {
  margin: 0;
  font-size: clamp(2.4rem, 7vw, 5rem);
  line-height: 0.95;
}
.actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  justify-content: flex-end;
}
.button {
  padding: 10px 16px;
  border: 1px solid #bca990;
  border-radius: 999px;
  color: #463525;
  background: #fffaf1;
  cursor: pointer;
}
.button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.game-layout {
  display: grid;
  grid-template-columns: minmax(320px, 720px) minmax(220px, 1fr);
  gap: 28px;
  align-items: start;
}
.panel {
  padding: 22px;
  border: 1px solid #d9cdbb;
  border-radius: 18px;
  background: #fffaf1;
}
.copy-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
.pgn-input { width: 100%; min-height: 150px; padding: 9px; border: 1px solid #cdbda8; border-radius: 8px; color: #463525; background: #fff; font: 0.78rem ui-monospace, monospace; resize: vertical; }
.copy-message { color: #39734a !important; font-weight: 700; }
.panel h2 {
  margin-top: 0;
}
.panel p {
  color: #6b6258;
  line-height: 1.5;
}
@media (max-width: 760px) {
  .header,
  .game-layout {
    display: block;
  }
  .actions {
    justify-content: flex-start;
    margin-top: 18px;
  }
  .panel {
    margin-top: 24px;
  }
}
</style>
