import type { EngineInfo, EngineLine, EngineScore } from './types'

function numberAfter(tokens: string[], name: string): number | null {
  const index = tokens.indexOf(name)
  if (index < 0 || !tokens[index + 1]) return null
  const value = Number(tokens[index + 1])
  return Number.isFinite(value) ? value : null
}

function parseScore(tokens: string[]): EngineScore | null {
  const index = tokens.indexOf('score')
  if (index < 0 || !tokens[index + 2]) return null
  const value = Number(tokens[index + 2])
  if (!Number.isFinite(value)) return null
  if (tokens[index + 1] === 'cp') return { type: 'cp', value }
  if (tokens[index + 1] === 'mate') return { type: 'mate', value }
  return null
}

export function parseInfoLine(line: string): EngineInfo | null {
  const tokens = line.trim().split(/\s+/)
  if (tokens[0] !== 'info') return null
  const pvIndex = tokens.indexOf('pv')
  return {
    depth: numberAfter(tokens, 'depth'),
    selDepth: numberAfter(tokens, 'seldepth'),
    multipv: numberAfter(tokens, 'multipv') ?? 1,
    score: parseScore(tokens),
    nodes: numberAfter(tokens, 'nodes'),
    nps: numberAfter(tokens, 'nps'),
    time: numberAfter(tokens, 'time'),
    pv: pvIndex < 0 ? [] : tokens.slice(pvIndex + 1)
  }
}

export function toEngineLines(infos: EngineInfo[], bestMove: string | null = null): EngineLine[] {
  const latest = new Map<number, EngineInfo>()
  for (const info of infos) latest.set(info.multipv, info)
  return [...latest.values()]
    .sort((left, right) => left.multipv - right.multipv)
    .map(info => ({
      multipv: info.multipv,
      depth: info.depth,
      score: info.score,
      moves: info.pv,
      bestMove
    }))
}
