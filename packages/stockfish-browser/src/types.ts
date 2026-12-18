export interface StockfishWorker {
  postMessage(message: string): void
  addEventListener(type: 'message' | 'error', listener: (event: MessageEvent | ErrorEvent) => void): void
  removeEventListener(type: 'message' | 'error', listener: (event: MessageEvent | ErrorEvent) => void): void
  terminate?(): void
}

export type EngineScore =
  | { type: 'cp'; value: number }
  | { type: 'mate'; value: number }

export interface EngineInfo {
  depth: number | null
  selDepth: number | null
  multipv: number
  score: EngineScore | null
  nodes: number | null
  nps: number | null
  time: number | null
  pv: string[]
}

export interface EngineLine {
  multipv: number
  depth: number | null
  score: EngineScore | null
  moves: string[]
  bestMove: string | null
}

export interface AnalyzeOptions {
  fen: string
  depth?: number
  movetime?: number
  multipv?: number
  onInfo?: (info: EngineInfo) => void
}

export interface StockfishClientOptions {
  worker: StockfishWorker
  readyTimeoutMs?: number
}
