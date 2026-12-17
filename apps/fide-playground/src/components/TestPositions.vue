<script setup lang="ts">
const emit = defineEmits<{ load: [fen: string] }>()
const positions = [
  {
    name: 'Старт',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  },
  { name: 'Мат', fen: '7k/6Q1/5K2/8/8/8/8/8 b - - 0 1' },
  { name: 'Пат', fen: '7k/8/6Q1/5K2/8/8/8/8 b - - 0 1' },
  { name: 'Рокировка', fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1' },
  { name: 'En passant', fen: '7k/8/8/3pP3/8/8/8/4K3 w - d6 0 1' },
  { name: 'Превращение', fen: '7k/P7/8/8/8/8/8/4K3 w - - 0 1' },
  { name: 'Связка', fen: 'k3r3/8/8/8/8/8/4R3/4K3 w - - 0 1' },
]
</script>

<template>
  <h3>Тестовые позиции</h3>
  <div class="positions">
    <button
      v-for="position in positions"
      :key="position.name"
      class="position-button"
      type="button"
      @click="emit('load', position.fen)"
    >
      {{ position.name }}
    </button>
  </div>
</template>

<style scoped>
.positions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
.position-button {
  padding: 7px 10px;
  border: 1px solid #bca990;
  border-radius: 7px;
  color: #463525;
  background: #fffaf1;
  cursor: pointer;
}
</style>
