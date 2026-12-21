<script setup lang="ts">
const props = defineProps<{
  fen: string
  fenError: string
  pgn: string
  pgnError: string
}>()

const emit = defineEmits<{
  'update:fen': [value: string]
  'update:pgn': [value: string]
  'load-fen': []
  'use-current-fen': []
  'import-pgn': []
  'export-pgn': []
}>()
</script>

<template>
  <section class="notation-panel">
    <h3>FEN</h3>
    <input :value="props.fen" class="notation-input" aria-label="FEN position" @input="emit('update:fen', ($event.target as HTMLInputElement).value)" />
    <div class="notation-actions">
      <button class="small-button" type="button" @click="emit('load-fen')">Загрузить</button>
      <button class="small-button" type="button" @click="emit('use-current-fen')">Текущая</button>
    </div>
    <p v-if="props.fenError" class="warning">{{ props.fenError }}</p>
    <h3>PGN</h3>
    <textarea :value="props.pgn" class="notation-input pgn-input" aria-label="PGN game" placeholder="Вставьте PGN основной линии" @input="emit('update:pgn', ($event.target as HTMLTextAreaElement).value)" />
    <div class="notation-actions">
      <button class="small-button" type="button" @click="emit('import-pgn')">Загрузить PGN</button>
      <button class="small-button" type="button" @click="emit('export-pgn')">Экспортировать</button>
    </div>
    <p v-if="props.pgnError" class="warning">{{ props.pgnError }}</p>
  </section>
</template>

<style scoped>
.notation-panel h3 { margin: 20px 0 8px; }
.notation-input { width: 100%; padding: 9px; border: 1px solid #cdbda8; border-radius: 8px; color: #463525; background: #fff; font: 0.78rem ui-monospace, monospace; }
.pgn-input { min-height: 150px; resize: vertical; }
.notation-actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
.small-button { padding: 7px 10px; border: 1px solid #bca990; border-radius: 7px; color: #463525; background: #fffaf1; cursor: pointer; }
.warning { color: #a33a2b; font-weight: 700; }
</style>
