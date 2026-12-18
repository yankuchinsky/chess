import type {
  AnalyzeOptions,
  EngineInfo,
  EngineLine,
  StockfishClientOptions,
  StockfishWorker
} from './types'
import { parseInfoLine, toEngineLines } from './uci'

export class StockfishClient {
  private readonly worker: StockfishWorker
  private readonly readyTimeoutMs: number
  private infos: EngineInfo[] = []
  private bestMove: string | null = null
  private infoCallback: ((info: EngineInfo) => void) | null = null
  private analysisResolve: ((lines: EngineLine[]) => void) | null = null
  private analysisReject: ((error: Error) => void) | null = null
  private readonly onMessage = (event: MessageEvent | ErrorEvent) => {
    if (!('data' in event)) return
    const line = String(event.data).trim()
    if (line === 'bestmove') return
    if (line.startsWith('bestmove ')) {
      this.bestMove = line.split(/\s+/)[1] ?? null
      this.analysisResolve?.(toEngineLines(this.infos, this.bestMove))
      this.analysisResolve = null
      this.analysisReject = null
      return
    }
    const info = parseInfoLine(line)
    if (info) {
      this.infos.push(info)
      this.infoCallback?.(info)
    }
  }
  private readonly onError = () => {
    this.analysisReject?.(new Error('Stockfish worker failed'))
    this.analysisResolve = null
    this.analysisReject = null
  }

  constructor(options: StockfishClientOptions) {
    this.worker = options.worker
    this.readyTimeoutMs = options.readyTimeoutMs ?? 5000
    this.worker.addEventListener('message', this.onMessage)
    this.worker.addEventListener('error', this.onError)
  }

  async start(): Promise<void> {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Stockfish ready timeout')), this.readyTimeoutMs)
      const listener = (event: MessageEvent | ErrorEvent) => {
        if ('data' in event && String(event.data).trim() === 'readyok') {
          clearTimeout(timer)
          this.worker.removeEventListener('message', listener)
          resolve()
        }
      }
      this.worker.addEventListener('message', listener)
      this.worker.postMessage('uci')
      this.worker.postMessage('isready')
    })
  }

  analyze(options: AnalyzeOptions): Promise<EngineLine[]> {
    this.stop()
    this.infos = []
    this.bestMove = null
    return new Promise<EngineLine[]>((resolve, reject) => {
      this.analysisResolve = resolve
      this.analysisReject = reject
      this.infoCallback = options.onInfo ?? null
      this.worker.postMessage(`position fen ${options.fen}`)
      if (options.multipv && options.multipv > 1) this.worker.postMessage(`setoption name MultiPV value ${options.multipv}`)
      const command = options.movetime ? `go movetime ${options.movetime}` : `go depth ${options.depth ?? 18}`
      this.worker.postMessage(command)
    })
  }

  stop(): void {
    this.worker.postMessage('stop')
  }

  dispose(): void {
    this.stop()
    this.worker.removeEventListener('message', this.onMessage)
    this.worker.removeEventListener('error', this.onError)
    this.infoCallback = null
    this.worker.terminate?.()
  }
}
