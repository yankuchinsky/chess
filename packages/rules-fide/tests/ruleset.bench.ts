import { bench, describe } from 'vitest'
import { RectangularTopology, legalMoves } from '@chess-kernel/core'
import { FideChessRuleSet } from '../src/index'

describe('FIDE move generation', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)
  const state = rules.createInitialState('benchmark-game', ['white', 'black'], topology)

  bench('generate legal moves from the initial position', () => {
    legalMoves(rules, state)
  })
})
