<script setup lang="ts">
import type { Move } from '@chess-kernel/core'
import { coordinate } from '@chess/vue-chess-board'
const props = defineProps<{ moves: readonly Move[] }>()
</script>

<template>
  <h3>История ходов</h3>
  <ol v-if="props.moves.length" class="history">
    <li v-for="(move, index) in props.moves" :key="index">
      <span v-if="index % 2 === 0">{{ Math.floor(index / 2) + 1 }}.</span
      ><span v-else>…</span>
      {{ coordinate(move.from.coords[0], move.from.coords[1]) }} →
      {{ coordinate(move.to.coords[0], move.to.coords[1]) }}
    </li>
  </ol>
  <p v-else class="muted">Ходов ещё нет.</p>
</template>

<style scoped>
.history {
  max-height: 240px;
  overflow: auto;
  margin: 0;
  padding-left: 24px;
  color: #55483c;
  line-height: 1.7;
}
.muted {
  color: #9c9184;
}
</style>
