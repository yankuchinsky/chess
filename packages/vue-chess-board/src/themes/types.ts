export interface ChessPieceTheme {
  readonly id: string
  readonly name: string
  readonly pieces: Readonly<Record<string, string>>
}
