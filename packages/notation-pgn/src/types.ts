import type { GameState, Move, PlayerId, RuleSet } from '@chess-kernel/core'

export type PgnResult = '1-0' | '0-1' | '1/2-1/2' | '*'

export type PgnHeaders = Readonly<Record<string, string>>

export interface PgnMove {
  readonly moveNumber: number
  readonly side: 'white' | 'black'
  readonly san: string
}

export interface PgnGame {
  readonly headers: PgnHeaders
  readonly moves: readonly PgnMove[]
  readonly result: PgnResult
}

export interface PgnDocument {
  readonly games: readonly PgnGame[]
}

export interface PgnParseOptions {
  readonly allowComments?: boolean
  readonly allowVariations?: boolean
  readonly allowNags?: boolean
}

export class PgnParseError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PgnParseError'
  }
}

export interface SanOptions {
  readonly pieceSymbols?: Readonly<Record<string, string>>
  readonly isInCheck?: (state: GameState, player: PlayerId) => boolean
}

export interface SanContext {
  readonly state: GameState
  readonly rules: RuleSet
  readonly options?: SanOptions
}

export type SanMove = Move
