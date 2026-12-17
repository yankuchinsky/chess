<script setup lang="ts">
import type { GameState } from '@chess-kernel/core'
defineProps<{
  state: GameState
  resultText: string
  currentPlayerInCheck: boolean
  legalMovesCount: number
}>()
</script>

<template>
  <p class="status">
    {{
      state.phase === 'finished'
        ? resultText || 'Партия завершена'
        : `Ход: ${state.currentPlayer} · Легальных ходов: ${legalMovesCount}`
    }}
  </p>
  <p v-if="currentPlayerInCheck && state.phase !== 'finished'" class="warning">
    {{ state.currentPlayer }} под шахом
  </p>
</template>

<style scoped>
.status {
  color: #6b6258;
}
.warning {
  color: #a33a2b;
  font-weight: 700;
}
</style>
