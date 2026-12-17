import type { ChessPieceTheme } from './types'

export const unicodeTheme: ChessPieceTheme = Object.freeze({
  id: 'unicode', name: 'Unicode', pieces: {
    'white:king': '♔', 'white:queen': '♕', 'white:rook': '♖', 'white:bishop': '♗', 'white:knight': '♘', 'white:pawn': '♙',
    'black:king': '♚', 'black:queen': '♛', 'black:rook': '♜', 'black:bishop': '♝', 'black:knight': '♞', 'black:pawn': '♟'
  }
})
