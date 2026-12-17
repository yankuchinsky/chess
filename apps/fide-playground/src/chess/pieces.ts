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
  'black:pawn': '♟',
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

export function coordinate(file: number, rank: number): string {
  return `${FILES[file]}${rank + 1}`
}
