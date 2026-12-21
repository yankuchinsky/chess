export interface FenDocument {
  placement: string
  activeColor: 'w' | 'b'
  castling: string
  enPassant: string
  halfmoveClock: number
  fullmoveNumber: number
}

export class FenParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'FenParseError'
  }
}

export function parseFen(source: string): FenDocument {
  const fields = source.trim().split(/\s+/)
  if (fields.length !== 6) throw new FenParseError('FEN must contain six fields')
  const [placement, activeColor, castling, enPassant, halfmove, fullmove] = fields
  if (activeColor !== 'w' && activeColor !== 'b') throw new FenParseError('FEN active color must be w or b')
  validatePlacement(placement)
  if (castling !== '-' && !/^[KQkq]+$/.test(castling)) throw new FenParseError(`Invalid FEN castling rights: ${castling}`)
  if (castling !== '-' && new Set(castling).size !== castling.length) throw new FenParseError('FEN castling rights contain duplicates')
  if (enPassant !== '-' && !/^[a-h][1-8]$/.test(enPassant)) throw new FenParseError(`Invalid en passant square: ${enPassant}`)
  return {
    placement,
    activeColor,
    castling,
    enPassant,
    halfmoveClock: parseCounter(halfmove, 'halfmove clock'),
    fullmoveNumber: parseCounter(fullmove, 'fullmove number')
  }
}

export function formatFen(document: FenDocument): string {
  validatePlacement(document.placement)
  if (document.activeColor !== 'w' && document.activeColor !== 'b') throw new FenParseError('FEN active color must be w or b')
  if (document.castling !== '-' && !/^[KQkq]+$/.test(document.castling)) throw new FenParseError('Invalid FEN castling rights')
  if (document.enPassant !== '-' && !/^[a-h][1-8]$/.test(document.enPassant)) throw new FenParseError('Invalid en passant square')
  if (!Number.isInteger(document.halfmoveClock) || document.halfmoveClock < 0) throw new FenParseError('Invalid FEN halfmove clock')
  if (!Number.isInteger(document.fullmoveNumber) || document.fullmoveNumber < 1) throw new FenParseError('Invalid FEN fullmove number')
  return [document.placement, document.activeColor, document.castling, document.enPassant, document.halfmoveClock, document.fullmoveNumber].join(' ')
}

function validatePlacement(placement: string): void {
  const ranks = placement.split('/')
  if (ranks.length !== 8) throw new FenParseError('FEN placement must contain eight ranks')
  for (const rank of ranks) {
    let files = 0
    for (const token of rank) {
      if (/^[1-8]$/.test(token)) files += Number(token)
      else if (/^[prnbqkPRNBQK]$/.test(token)) files++
      else throw new FenParseError(`Invalid FEN piece: ${token}`)
    }
    if (files !== 8) throw new FenParseError('FEN rank does not contain eight squares')
  }
}

function parseCounter(value: string, field: string): number {
  if (!/^\d+$/.test(value)) throw new FenParseError(`Invalid FEN ${field}: ${value}`)
  return Number(value)
}
