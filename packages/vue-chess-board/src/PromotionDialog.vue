<script setup lang="ts">
import type { Move } from '@chess-kernel/core'
import type { ChessPieceTheme } from './themes/types'

const props = defineProps<{ moves: readonly Move[]; theme: ChessPieceTheme; owner: string }>()
const emit = defineEmits<{ select: [move: Move]; cancel: [] }>()
const promotionName = (move: Move) => (move.metadata as { promotion?: string } | undefined)?.promotion ?? ''
</script>

<template>
  <div class="promotion-backdrop" role="presentation" @click.self="emit('cancel')">
    <section class="promotion-dialog" role="dialog" aria-modal="true" aria-label="Выбор превращения">
      <h2>Выберите фигуру</h2>
      <div class="promotion-options">
        <button v-for="move in props.moves" :key="move.id" class="promotion-option" type="button" :aria-label="promotionName(move)" @click="emit('select', move)">
          {{ props.theme.pieces[`${props.owner}:${promotionName(move)}`] ?? promotionName(move).slice(0, 1).toUpperCase() }}
        </button>
      </div>
      <button class="promotion-cancel" type="button" @click="emit('cancel')">Отмена</button>
    </section>
  </div>
</template>

<style scoped>
.promotion-backdrop { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; padding: 20px; background: #1d1710aa; }
.promotion-dialog { width: min(420px, 100%); padding: 24px; border: 1px solid #d9cdbb; border-radius: 18px; background: #fffaf1; box-shadow: 0 24px 80px #0005; text-align: center; }
.promotion-dialog h2 { margin: 0 0 20px; color: #463525; }
.promotion-options { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.promotion-option { aspect-ratio: 1; border: 1px solid #bca990; border-radius: 12px; color: #463525; background: #f0d9b5; font: 3rem Georgia, serif; cursor: pointer; }
.promotion-option:hover, .promotion-option:focus-visible { border-color: #b87932; background: #e7b84b; outline: none; }
.promotion-cancel { margin-top: 18px; padding: 8px 14px; border: 1px solid #bca990; border-radius: 8px; color: #463525; background: #fff; cursor: pointer; }
</style>
