import { shallowRef } from 'vue'
import type { GameState, Move } from '@chess-kernel/core'
import { createFideGame } from '@chess-kernel/rules-fide'

export function useFideGame() {
  const game = createFideGame({
    gameId: 'playground-game',
    players: ['white', 'black'],
  })
  const state = shallowRef<GameState>(game.state)

  const sync = () => {
    state.value = game.state
  }
  const play = (move: Move) => {
    const result = game.play(move)
    sync()
    return result
  }
  const undo = () => {
    const changed = game.undo()
    sync()
    return changed
  }
  const restart = () => {
    game.restart()
    sync()
  }
  const loadFen = (fen: string) => {
    game.loadFen(fen)
    sync()
  }

  return { game, state, play, undo, restart, loadFen, sync }
}
