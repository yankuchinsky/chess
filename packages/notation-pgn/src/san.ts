import {
  getPieceAt,
  getPositionOf,
  legalMoves,
  playMove
} from '@chess-kernel/core'
import type { GameState, Move, Piece, RuleSet } from '@chess-kernel/core'
import type { SanContext, SanOptions } from './types'

const DEFAULT_SYMBOLS: Readonly<Record<string, string>> = {
  king: 'K',
  queen: 'Q',
  rook: 'R',
  bishop: 'B',
  knight: 'N',
  pawn: ''
}

export function formatSan(context: SanContext, move: Move): string {
  const { state, rules } = context
  const options = context.options ?? {}
  const piece = state.board.pieces.get(move.pieceId)
  if (!piece) throw new Error(`Cannot format SAN: piece "${move.pieceId}" is missing`)

  const metadata = move.metadata as { kind?: string; side?: string; promotion?: string } | undefined
  if (metadata?.kind === 'castle') {
    return withCheckSuffix(
      `O-${metadata.side === 'queen' ? 'O-O' : 'O'}`,
      state,
      rules,
      move,
      options
    )
  }

  const capture = Boolean(getPieceAt(state.board, move.to)) || metadata?.kind === 'en-passant'
  const symbol = (options.pieceSymbols ?? DEFAULT_SYMBOLS)[piece.type] ?? piece.type[0].toUpperCase()
  const disambiguation = symbol ? ambiguousOrigin(state, rules, move, piece) : pawnOrigin(state, move, capture)
  const promotion = metadata?.kind === 'promotion' && metadata.promotion
    ? `=${(options.pieceSymbols ?? DEFAULT_SYMBOLS)[metadata.promotion] ?? metadata.promotion[0].toUpperCase()}`
    : ''

  return withCheckSuffix(
    `${symbol}${disambiguation}${capture ? 'x' : ''}${squareName(move.to)}${promotion}`,
    state,
    rules,
    move,
    options
  )
}

export function findMoveBySan(context: SanContext, san: string): Move | undefined {
  const normalized = san.trim().replace(/[+#]$/, '')
  return legalMoves(context.rules, context.state).find((move) => {
    const formatted = formatSan(context, move).replace(/[+#]$/, '')
    return formatted === normalized
  })
}

function ambiguousOrigin(state: GameState, rules: RuleSet, move: Move, piece: Piece): string {
  const alternatives = legalMoves(rules, state).filter((candidate) => {
    if (candidate.id === move.id || candidate.to.coords.join(',') !== move.to.coords.join(',')) return false
    return state.board.pieces.get(candidate.pieceId)?.type === piece.type
  })
  if (alternatives.length === 0) return ''

  const from = getPositionOf(state.board, move.pieceId)
  if (!from) return ''
  const sameFile = alternatives.some((candidate) => candidate.from.coords[0] === from.coords[0])
  const sameRank = alternatives.some((candidate) => candidate.from.coords[1] === from.coords[1])
  if (!sameFile) return String.fromCharCode(97 + from.coords[0])
  if (!sameRank) return String(from.coords[1] + 1)
  return squareName(from)
}

function pawnOrigin(state: GameState, move: Move, capture: boolean): string {
  if (!capture) return ''
  return String.fromCharCode(97 + move.from.coords[0])
}

function withCheckSuffix(
  san: string,
  state: GameState,
  rules: RuleSet,
  move: Move,
  options: SanOptions
): string {
  if (!options.isInCheck) return san
  const outcome = playMove(rules, state, move)
  if (!outcome.ok || !options.isInCheck(outcome.state, outcome.state.currentPlayer)) return san
  return `${san}${outcome.state.result?.reason === 'checkmate' ? '#' : '+'}`
}

function squareName(position: { readonly coords: readonly number[] }): string {
  return `${String.fromCharCode(97 + position.coords[0])}${position.coords[1] + 1}`
}
