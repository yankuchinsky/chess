export const PIECE_GLYPHS: Record<string, string> = {
  'white:king': '♔',
  'white:queen': '♕',
  'white:rook': '♖',
  'white:bishop': '♗',
  'white:knight': '♘',
  'white:pawn': '♙',
  'black:king': '♚',
  'black:queen': '♛',
  'black:rook': '♜',
  'black:bishop': '♝',
  'black:knight': '♞',
  'black:pawn': '♟'
}

export const coordinate = (file: number, rank: number) =>
  `${String.fromCharCode(97 + file)}${rank + 1}`
