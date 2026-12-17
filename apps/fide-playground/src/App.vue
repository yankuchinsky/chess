<script setup lang="ts">
import { computed, ref, shallowRef } from 'vue';
import { createPosition, getPieceAt } from '@chess-kernel/core';
import type { GameState } from '@chess-kernel/core';
import { FideGame } from '@chess-kernel/rules-fide';

const game = new FideGame({ gameId: 'playground-game', players: ['white', 'black'] });
const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const glyphs: Record<string, string> = {
  'white:king': '♔', 'white:queen': '♕', 'white:rook': '♖', 'white:bishop': '♗', 'white:knight': '♘', 'white:pawn': '♙',
  'black:king': '♚', 'black:queen': '♛', 'black:rook': '♜', 'black:bishop': '♝', 'black:knight': '♞', 'black:pawn': '♟'
};
const state = shallowRef<GameState>(game.state);
const selectedPieceId = shallowRef<string | null>(null);
const fenInput = ref(game.toFen());
const fenError = ref('');
const cells = computed(() => Array.from({ length: 8 }, (_, row) => {
  const rank = 7 - row;
  return Array.from({ length: 8 }, (_, file) => createPosition(file, rank));
}).flat());
const selectedMoves = computed(() => selectedPieceId.value ? game.movesForPiece(selectedPieceId.value) : []);
const currentPlayerInCheck = computed(() => game.isInCheck(state.value.currentPlayer));
const resultText = computed(() => {
  const result = state.value.result;
  if (!result) return '';
  return 'winner' in result ? `Мат: ${result.winner} победил` : `Ничья: ${result.reason}`;
});
const status = computed(() => state.value.phase === 'finished'
  ? resultText.value || 'Партия завершена'
  : `Ход: ${state.value.currentPlayer} · Легальных ходов: ${game.legalMoves.length}`);
const currentFen = computed(() => {
  state.value;
  return game.toFen();
});
const pieceAt = (file: number, rank: number) => getPieceAt(state.value.board, createPosition(file, rank));
const coordinate = (file: number, rank: number) => `${files[file]}${rank + 1}`;
const isSelected = (file: number, rank: number) => pieceAt(file, rank)?.id === selectedPieceId.value;
const isTarget = (file: number, rank: number) => selectedMoves.value.some((move) => move.to.coords[0] === file && move.to.coords[1] === rank);

function clickCell(file: number, rank: number) {
  if (state.value.phase === 'finished') return;
  const piece = pieceAt(file, rank);
  const targetMoves = selectedMoves.value.filter((move) => move.to.coords[0] === file && move.to.coords[1] === rank);
  let targetMove = targetMoves[0];
  if (targetMoves.length > 1) {
    const choice = (window.prompt('Превращение: q — ферзь, r — ладья, b — слон, n — конь', 'q') ?? 'q').toLowerCase();
    const types: Record<string, string> = { q: 'queen', r: 'rook', b: 'bishop', n: 'knight' };
    targetMove = targetMoves.find((move) => (move.metadata as { promotion?: string } | undefined)?.promotion === types[choice]);
  }
  if (targetMove) {
    const outcome = game.play(targetMove);
    if (outcome.ok) state.value = game.state;
    fenInput.value = currentFen.value;
    selectedPieceId.value = null;
    return;
  }
  selectedPieceId.value = piece?.owner === state.value.currentPlayer ? piece.id : null;
}

const history = computed(() => state.value.moveHistory.map((move, index) => ({
  number: Math.floor(index / 2) + 1,
  side: index % 2 === 0 ? 'white' : 'black',
  value: `${coordinate(move.from.coords[0], move.from.coords[1])} → ${coordinate(move.to.coords[0], move.to.coords[1])}`
})));

function reset() {
  game.restart();
  state.value = game.state;
  selectedPieceId.value = null;
  fenInput.value = currentFen.value;
  fenError.value = '';
}

function undo() {
  if (game.undo()) {
    state.value = game.state;
    selectedPieceId.value = null;
    fenInput.value = currentFen.value;
  }
}

function loadFen() {
  try {
    game.loadFen(fenInput.value);
    state.value = game.state;
    selectedPieceId.value = null;
    fenError.value = '';
  } catch (error) {
    fenError.value = error instanceof Error ? error.message : 'Не удалось загрузить FEN';
  }
}

function useCurrentFen() {
  fenInput.value = currentFen.value;
  fenError.value = '';
}
</script>

<template>
  <main class="shell">
    <header class="header">
      <div><p class="eyebrow">Visual rules playground</p><h1>FIDE Playground</h1><p class="status">{{ status }}</p></div>
      <div class="actions">
        <button class="reset" type="button" :disabled="!game.canUndo" @click="undo">Отменить ход</button>
        <button class="reset" type="button" @click="reset">Новая партия</button>
      </div>
    </header>
    <section class="game-layout">
      <div class="board" aria-label="Шахматная доска">
        <button v-for="cell in cells" :key="coordinate(cell.coords[0], cell.coords[1])" class="cell" :class="{ light: (cell.coords[0] + cell.coords[1]) % 2 === 0, dark: (cell.coords[0] + cell.coords[1]) % 2 !== 0, selected: isSelected(cell.coords[0], cell.coords[1]), target: isTarget(cell.coords[0], cell.coords[1]) }" type="button" :aria-label="coordinate(cell.coords[0], cell.coords[1])" @click="clickCell(cell.coords[0], cell.coords[1])">
          <span v-if="pieceAt(cell.coords[0], cell.coords[1])" class="piece">{{ glyphs[`${pieceAt(cell.coords[0], cell.coords[1])?.owner}:${pieceAt(cell.coords[0], cell.coords[1])?.type}`] }}</span>
          <span v-if="isTarget(cell.coords[0], cell.coords[1])" class="target-dot" />
        </button>
      </div>
      <aside class="panel">
        <h2>Состояние партии</h2>
        <p v-if="resultText" class="warning">{{ resultText }}</p>
        <p v-else-if="currentPlayerInCheck" class="warning">{{ state.currentPlayer }} под шахом</p>
        <p v-else>Выбери фигуру, чтобы увидеть доступные клетки.</p>
        <dl><dt>Партия</dt><dd>{{ state.id }}</dd><dt>Фаза</dt><dd>{{ state.phase }}</dd><dt>Фигур на доске</dt><dd>{{ state.board.pieces.size }}</dd><dt>Выбрано ходов</dt><dd>{{ selectedMoves.length }}</dd></dl>
        <h3>История ходов</h3>
        <ol v-if="history.length" class="history"><li v-for="(item, index) in history" :key="index"><span v-if="item.side === 'white'">{{ item.number }}.</span><span v-else>…</span> {{ item.value }}</li></ol>
        <p v-else class="muted">Ходов ещё нет.</p>
        <h3>FEN</h3>
        <input v-model="fenInput" class="fen-input" aria-label="FEN position" />
        <div class="fen-actions"><button class="small-button" type="button" @click="loadFen">Загрузить</button><button class="small-button" type="button" @click="useCurrentFen">Текущая</button></div>
        <p v-if="fenError" class="warning">{{ fenError }}</p>
      </aside>
    </section>
  </main>
</template>

<style>
:root { color: #202124; background: #f5f1e8; font-family: Inter, ui-sans-serif, system-ui, sans-serif; }
* { box-sizing: border-box; } body { margin: 0; min-width: 320px; } button { font: inherit; }
.shell { width: min(1120px, calc(100% - 32px)); margin: 0 auto; padding: 48px 0; }
.header { display: flex; align-items: end; justify-content: space-between; gap: 24px; margin-bottom: 32px; }
.eyebrow { margin: 0 0 10px; color: #8a5a31; font-size: .75rem; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
h1 { margin: 0; font-size: clamp(2.4rem, 7vw, 5rem); line-height: .95; } .status { color: #6b6258; }
.actions { display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; } .reset { padding: 10px 16px; border: 1px solid #bca990; border-radius: 999px; color: #463525; background: #fffaf1; cursor: pointer; } .reset:disabled { cursor: not-allowed; opacity: .45; }
.game-layout { display: grid; grid-template-columns: minmax(320px, 720px) minmax(220px, 1fr); gap: 28px; align-items: start; }
.board { display: grid; grid-template-columns: repeat(8, minmax(0, 1fr)); grid-template-rows: repeat(8, minmax(0, 1fr)); aspect-ratio: 1; overflow: hidden; border: 8px solid #4a3524; border-radius: 12px; box-shadow: 0 20px 60px #5e43202a; }
.cell { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; overflow: hidden; padding: 0; border: 0; cursor: pointer; }
.light { background: #f1dfbb; } .dark { background: #a96f43; } .selected { box-shadow: inset 0 0 0 5px #e6b84a; } .target { box-shadow: inset 0 0 0 4px #d48737; }
.piece { position: relative; z-index: 1; max-width: 90%; max-height: 90%; font-family: Georgia, serif; font-size: clamp(1.5rem, 8vw, 5rem); line-height: 1; text-shadow: 1px 2px 0 #0002; }
.target-dot { position: absolute; width: 18%; aspect-ratio: 1; border-radius: 50%; background: #5b3b26aa; }
.panel { padding: 22px; border: 1px solid #d9cdbb; border-radius: 18px; background: #fffaf1; } .panel h2 { margin-top: 0; } .panel p { color: #6b6258; line-height: 1.5; }
.panel h3 { margin: 28px 0 12px; } .warning { color: #a33a2b !important; font-weight: 700; } .muted { color: #9c9184 !important; }
.history { max-height: 240px; overflow: auto; margin: 0; padding-left: 24px; color: #55483c; line-height: 1.7; }
.fen-input { width: 100%; padding: 9px; border: 1px solid #cdbda8; border-radius: 8px; color: #463525; background: #fff; font: .78rem ui-monospace, monospace; }
.fen-actions { display: flex; gap: 8px; margin-top: 8px; } .small-button { padding: 7px 10px; border: 1px solid #bca990; border-radius: 7px; color: #463525; background: #fffaf1; cursor: pointer; }
dl { display: grid; grid-template-columns: 1fr auto; gap: 10px; margin: 24px 0 0; font-size: .9rem; } dt { color: #8b8175; } dd { margin: 0; font-weight: 700; }
@media (max-width: 760px) { .header, .game-layout { display: block; } .reset { margin-top: 18px; } .panel { margin-top: 24px; } }
</style>
