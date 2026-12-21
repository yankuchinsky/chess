import { FenParseError, formatFen, parseFen } from '../src'

const initial = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'

describe('FEN notation', () => {
  it('round-trips the six fields', () => {
    expect(formatFen(parseFen(initial))).toBe(initial)
  })

  it('validates placement and counters', () => {
    expect(() => parseFen('8/8/8/8/8/8/8/9 w - - 0 1')).toThrow(FenParseError)
    expect(() => parseFen('8/8/8/8/8/8/8/8 w KQK - 0 1')).toThrow('duplicates')
    expect(() => parseFen('8/8/8/8/8/8/8/8 w - - -1 1')).toThrow(FenParseError)
  })
})
