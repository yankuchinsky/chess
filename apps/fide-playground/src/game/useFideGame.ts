import { shallowRef } from 'vue'
import type { GameState, Move } from '@chess-kernel/core'
import { createFideGame } from '@chess-kernel/rules-fide'
import { exportPgn, findMoveBySan, formatSan, parsePgn } from '@chess-kernel/notation-pgn'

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

  const exportPgnText = () => {
    const result = game.state.result
    const pgnResult = !result
      ? '*'
      : 'winner' in result
        ? result.winner === game.players[0] ? '1-0' : '0-1'
        : '1/2-1/2'
    return exportPgn({
      games: [{
        headers: { Event: 'FIDE Playground', Result: pgnResult },
        moves: game.state.moveHistory.map((move, index) => ({
          moveNumber: Math.floor(index / 2) + 1,
          side: index % 2 === 0 ? 'white' : 'black',
          san: formatMove(index, move)
        })),
        result: pgnResult
      }]
    })
  }

  const loadPgn = (text: string) => {
    const document = parsePgn(text)
    if (document.games.length !== 1) throw new Error('Загрузите PGN с одной партией')
    game.restart()
    for (const pgnMove of document.games[0].moves) {
      const move = findMoveBySan({ state: game.state, rules: game.rules, options: { isInCheck: (nextState, player) => game.rules.isInCheck(nextState, player) } }, pgnMove.san)
      if (!move) throw new Error(`Не удалось найти ход SAN: ${pgnMove.san}`)
      const outcome = game.play(move)
      if (!outcome.ok) throw new Error(`Не удалось применить ход SAN: ${pgnMove.san}`)
    }
    sync()
  }

  const formatMove = (index: number, move: Move) => {
    const snapshot = game.stateHistory[index]
    if (!snapshot) throw new Error(`Отсутствует snapshot для хода ${index + 1}`)
    return formatSan({ state: snapshot, rules: game.rules, options: { isInCheck: (nextState, player) => game.rules.isInCheck(nextState, player) } }, move)
  }

  return { game, state, play, undo, restart, loadFen, loadPgn, exportPgnText, sync }
}
