<script setup lang="ts">
const props = defineProps<{
  modelValue: string
  currentFen: string
  error: string
}>()
const emit = defineEmits<{
  'update:modelValue': [value: string]
  load: []
  current: []
}>()
</script>

<template>
  <h3>FEN</h3>
  <input
    :value="props.modelValue"
    class="fen-input"
    aria-label="FEN position"
    @input="
      emit('update:modelValue', ($event.target as HTMLInputElement).value)
    "
  />
  <div class="fen-actions">
    <button class="small-button" type="button" @click="emit('load')">
      Загрузить</button
    ><button class="small-button" type="button" @click="emit('current')">
      Текущая
    </button>
  </div>
  <p v-if="props.error" class="warning">{{ props.error }}</p>
</template>

<style scoped>
.fen-input {
  width: 100%;
  padding: 9px;
  border: 1px solid #cdbda8;
  border-radius: 8px;
  color: #463525;
  background: #fff;
  font:
    0.78rem ui-monospace,
    monospace;
}
.fen-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}
.small-button {
  padding: 7px 10px;
  border: 1px solid #bca990;
  border-radius: 7px;
  color: #463525;
  background: #fffaf1;
  cursor: pointer;
}
.warning {
  color: #a33a2b;
  font-weight: 700;
}
</style>
