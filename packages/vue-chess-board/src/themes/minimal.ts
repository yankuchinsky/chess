import type { ChessPieceTheme } from './types'

export const minimalTheme: ChessPieceTheme = Object.freeze({
  id: 'minimal', name: 'Минималистичная', pieces: {
    'white:king': 'K', 'white:queen': 'Q', 'white:rook': 'R', 'white:bishop': 'B', 'white:knight': 'N', 'white:pawn': 'P',
    'black:king': 'k', 'black:queen': 'q', 'black:rook': 'r', 'black:bishop': 'b', 'black:knight': 'n', 'black:pawn': 'p'
  }
})
