import type { PgnDocument, PgnGame, PgnHeaders, PgnMove, PgnParseOptions, PgnResult } from './types'
import { PgnParseError } from './types'

const RESULTS: readonly PgnResult[] = ['1-0', '0-1', '1/2-1/2', '*']
const STANDARD_TAGS = ['Event', 'Site', 'Date', 'Round', 'White', 'Black', 'Result']

export function parsePgn(text: string, options: PgnParseOptions = {}): PgnDocument {
  const sections = splitGames(text)
  if (sections.length === 0) throw new PgnParseError('PGN document does not contain a game')
  return Object.freeze({ games: Object.freeze(sections.map((section) => parseGame(section, options))) })
}

export function exportPgn(document: PgnDocument): string {
  return document.games.map(exportGame).join('\n\n')
}

function parseGame(section: string, options: PgnParseOptions): PgnGame {
  const headers: Record<string, string> = {}
  const movetext = section.replace(/^\s*\[([^\]]+)\]\s*$/gm, (_line, content: string) => {
    const match = content.match(/^(\S+)\s+"((?:\\.|[^"])*)"$/)
    if (!match) throw new PgnParseError(`Invalid PGN tag: [${content}]`)
    headers[match[1]] = match[2].replace(/\\([\\"])/g, '$1')
    return ''
  })

  let text = movetext.trim()
  if (text.includes('{') || text.includes('}')) {
    if (!options.allowComments) throw new PgnParseError('PGN comments are not enabled')
    text = text.replace(/\{[^}]*\}/g, ' ')
  }
  if (text.includes('(') || text.includes(')')) {
    if (!options.allowVariations) throw new PgnParseError('PGN variations are not enabled')
    text = removeVariations(text)
  }

  const moves: PgnMove[] = []
  let moveNumber = 1
  let side: 'white' | 'black' = 'white'
  let result: PgnResult = '*'
  const tokens = text.replace(/(\d+)\.\.\./g, ' $1... ').replace(/(\d+)\./g, ' $1. ').split(/\s+/).filter(Boolean)

  for (const token of tokens) {
    if (/^\d+\.\.\.$/.test(token)) {
      moveNumber = Number(token.slice(0, -3))
      side = 'black'
      continue
    }
    if (/^\d+\.$/.test(token)) {
      moveNumber = Number(token.slice(0, -1))
      side = 'white'
      continue
    }
    if (RESULTS.includes(token as PgnResult)) {
      result = token as PgnResult
      continue
    }
    if (token.startsWith('$')) {
      if (!options.allowNags) throw new PgnParseError('PGN NAGs are not enabled')
      continue
    }
    if (/^[!?]+$/.test(token)) continue
    moves.push({ moveNumber, side, san: token })
    if (side === 'white') side = 'black'
    else {
      side = 'white'
      moveNumber += 1
    }
  }

  if (headers.Result && headers.Result !== result && result !== '*') {
    throw new PgnParseError(`Header result ${headers.Result} does not match movetext result ${result}`)
  }
  headers.Result = result
  return Object.freeze({ headers: Object.freeze(headers), moves: Object.freeze(moves), result })
}

function exportGame(game: PgnGame): string {
  const headers = Object.entries(game.headers)
    .sort(([a], [b]) => STANDARD_TAGS.indexOf(a) - STANDARD_TAGS.indexOf(b) || a.localeCompare(b))
    .map(([key, value]) => `[${key} "${escapeTag(value)}"]`)
  const movetext: string[] = []
  for (const move of game.moves) {
    if (move.side === 'white') movetext.push(`${move.moveNumber}.`, move.san)
    else movetext.push(move.san)
  }
  movetext.push(game.result)
  return `${headers.join('\n')}${headers.length ? '\n\n' : ''}${movetext.join(' ')}`
}

function splitGames(text: string): string[] {
  return text.trim().split(/\n\s*\n(?=\[)/).map((section) => section.trim()).filter(Boolean)
}

function removeVariations(text: string): string {
  let result = text
  while (result.includes('(')) {
    const next = result.replace(/\([^()]*\)/g, ' ')
    if (next === result) throw new PgnParseError('Unbalanced PGN variation')
    result = next
  }
  if (result.includes(')')) throw new PgnParseError('Unbalanced PGN variation')
  return result
}

function escapeTag(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}
