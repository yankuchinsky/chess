import { exportPgn, parsePgn, PgnParseError } from '../src/index'

const source = `[Event "Friendly game"]
[Site "Local"]
[Date "2026.12.17"]
[Round "1"]
[White "Alice"]
[Black "Bob"]
[Result "1-0"]

1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0`

describe('PGN parser and exporter', () => {
  it('parses headers, move numbers, SAN and result', () => {
    const document = parsePgn(source)
    const game = document.games[0]

    expect(document.games).toHaveLength(1)
    expect(game.headers.Event).toBe('Friendly game')
    expect(game.headers.White).toBe('Alice')
    expect(game.moves).toHaveLength(6)
    expect(game.moves[0]).toEqual({ moveNumber: 1, side: 'white', san: 'e4' })
    expect(game.moves[1]).toEqual({ moveNumber: 1, side: 'black', san: 'e5' })
    expect(game.result).toBe('1-0')
  })

  it('exports canonical movetext and round-trips it', () => {
    const parsed = parsePgn(source)
    const exported = exportPgn(parsed)
    const restored = parsePgn(exported)

    expect(exported).toContain('[Event "Friendly game"]')
    expect(exported).toContain('1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 1-0')
    expect(restored).toEqual(parsed)
  })

  it('parses multiple games', () => {
    const secondGame = source
      .replace('[Result "1-0"]', '[Result "0-1"]')
      .replace('Alice', 'Carol')
      .replace('a6 1-0', 'a6 0-1')
    const document = parsePgn(`${source}\n\n${secondGame}`)

    expect(document.games).toHaveLength(2)
    expect(document.games[1].headers.White).toBe('Carol')
    expect(document.games[1].result).toBe('0-1')
  })

  it('rejects unsupported extensions unless explicitly enabled', () => {
    expect(() => parsePgn(`${source} {comment}`)).toThrow(PgnParseError)
    expect(() => parsePgn(`${source} $1`)).toThrow(PgnParseError)
    expect(() => parsePgn(`${source} (1. d4 d5)`)).toThrow(PgnParseError)
  })

  it('rejects a result mismatch between headers and movetext', () => {
    expect(() => parsePgn(source.replace('[Result "1-0"]', '[Result "0-1"]'))).toThrow(
      'does not match movetext result'
    )
  })
})
