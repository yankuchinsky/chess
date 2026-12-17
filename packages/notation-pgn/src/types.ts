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
