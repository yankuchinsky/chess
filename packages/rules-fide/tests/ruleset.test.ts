import {
  Move,
  RectangularTopology,
  createBoard,
  createGameState,
  createPiece,
  createPosition,
  getOccupiedPositions,
  getPieceAt,
  legalMoves,
  playMove,
  validateBoard,
} from '@chess-kernel/core'
import { createFideGame, deserializeFideState, fidePlugin, FideChessRuleSet, FideGame, PIECE_TYPES } from '../src/index'

describe('FideChessRuleSet stage 0', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)

  it('creates a valid initial state with 32 pieces', () => {
    const state = rules.createInitialState(
      'smoke-game',
      ['player-a', 'player-b'],
      topology
    )

    expect(state.phase).toBe('not-started')
    expect(state.currentPlayer).toBe('player-a')
    expect(state.board.pieces.size).toBe(32)
    expect(getOccupiedPositions(state.board)).toHaveLength(32)
    expect(validateBoard(state.board)).toEqual([])
  })

  it('uses the supplied player ids for both sides', () => {
    const state = rules.createInitialState(
      'custom-players',
      ['alice', 'bob'],
      topology
    )
    const owners = new Set(
      [...state.board.pieces.values()].map((piece) => piece.owner)
    )

    expect(owners).toEqual(new Set(['alice', 'bob']))
    expect(
      [...state.board.pieces.values()].filter(
        (piece) => piece.type === PIECE_TYPES.KING
      )
    ).toHaveLength(2)
  })

  it('rejects invalid player and topology configuration', () => {
    expect(() =>
      rules.createInitialState('bad-players', ['only-one'], topology)
    ).toThrow()
    expect(() =>
      rules.createInitialState(
        'bad-topology',
        ['a', 'b'],
        new RectangularTopology(10, 8)
      )
    ).toThrow()
  })
})

describe('FIDE plugin descriptor', () => {
  it('creates rulesets and games through the plugin boundary', () => {
    expect(fidePlugin.id).toBe('fide-chess')
    expect(fidePlugin.createRuleset()).toBeInstanceOf(FideChessRuleSet)
    expect(createFideGame({ gameId: 'plugin-game' }).state.id).toBe('plugin-game')
    expect(fidePlugin.capabilities).toEqual(expect.arrayContaining(['fen', 'promotion']))
  })
})

describe('FideChessRuleSet stage 1 movement', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)
  const initial = () =>
    rules.createInitialState(
      'movement-game',
      ['white-player', 'black-player'],
      topology
    )

  const moveAt = (
    state: ReturnType<typeof initial>,
    from: [number, number],
    to: [number, number]
  ): Move => {
    const move = legalMoves(rules, state).find(
      (candidate) =>
        candidate.from.coords[0] === from[0] &&
        candidate.from.coords[1] === from[1] &&
        candidate.to.coords[0] === to[0] &&
        candidate.to.coords[1] === to[1]
    )
    if (!move) throw new Error(`Move [${from}] -> [${to}] was not generated`)
    return move
  }

  it('generates the twenty legal geometric moves from the initial position', () => {
    expect(legalMoves(rules, initial())).toHaveLength(20)
  })

  it('generates knight moves while other back-rank pieces remain blocked', () => {
    const moves = legalMoves(rules, initial())
    expect(
      moves
        .filter((move) => move.pieceId === 'p1-knight-1')
        .map((move) => [...move.to.coords])
    ).toEqual([
      [2, 2],
      [0, 2],
    ])
    expect(moves.filter((move) => move.pieceId === 'p1-bishop-2')).toHaveLength(
      0
    )
    expect(moves.filter((move) => move.pieceId === 'p1-rook-0')).toHaveLength(0)
    expect(moves.filter((move) => move.pieceId === 'p1-queen-3')).toHaveLength(
      0
    )
  })

  it('generates one- and two-square pawn moves for both players', () => {
    const state = initial()
    const whiteMoves = legalMoves(rules, state).filter(
      (move) => move.pieceId === 'p1-pawn-4'
    )
    expect(whiteMoves.map((move) => [...move.to.coords])).toEqual([
      [4, 2],
      [4, 3],
    ])

    const whiteMove = moveAt(state, [4, 1], [4, 3])
    const afterWhite = playMove(rules, state, whiteMove)
    expect(afterWhite.ok).toBe(true)
    if (!afterWhite.ok) return
    const blackMoves = legalMoves(rules, afterWhite.state).filter(
      (move) => move.pieceId === 'p2-pawn-4'
    )
    expect(blackMoves.map((move) => [...move.to.coords])).toEqual([
      [4, 5],
      [4, 4],
    ])
  })

  it('does not allow a pawn to move diagonally without a capture', () => {
    const moves = legalMoves(rules, initial()).filter(
      (move) => move.pieceId === 'p1-pawn-4'
    )
    expect(moves.some((move) => move.to.coords[0] !== 4)).toBe(false)
  })

  it('matches the canonical perft counts for the initial position', () => {
    const perft = (
      state: ReturnType<typeof initial>,
      depth: number
    ): number => {
      if (depth === 0) return 1

      return legalMoves(rules, state).reduce((total, move) => {
        const outcome = playMove(rules, state, move)
        if (!outcome.ok)
          throw new Error(`Generated move was rejected: ${move.id}`)
        return total + perft(outcome.state, depth - 1)
      }, 0)
    }

    const state = initial()
    expect(perft(state, 1)).toBe(20)
    expect(perft(state, 2)).toBe(400)
    expect(perft(state, 3)).toBe(8902)
    expect(perft(state, 4)).toBe(197281)
  })

  it('generates every piece geometry on an open board', () => {
    const state = createGameState('geometry-game', createBoard(topology, [
      { piece: createPiece('white-king', PIECE_TYPES.KING, 'white'), position: createPosition(4, 0) },
      { piece: createPiece('white-queen', PIECE_TYPES.QUEEN, 'white'), position: createPosition(3, 2) },
      { piece: createPiece('white-rook', PIECE_TYPES.ROOK, 'white'), position: createPosition(0, 0) },
      { piece: createPiece('white-bishop', PIECE_TYPES.BISHOP, 'white'), position: createPosition(2, 2) },
      { piece: createPiece('white-knight', PIECE_TYPES.KNIGHT, 'white'), position: createPosition(1, 2) },
      { piece: createPiece('white-pawn', PIECE_TYPES.PAWN, 'white'), position: createPosition(6, 1) },
      { piece: createPiece('black-king', PIECE_TYPES.KING, 'black'), position: createPosition(7, 7) }
    ]), ['white', 'black'], 'white')
    const moves = legalMoves(rules, state)
    const targetsFor = (pieceId: string) => moves
      .filter((move) => move.pieceId === pieceId)
      .map((move) => move.to.coords.join(','))

    expect(targetsFor('white-king')).toContain('4,1')
    expect(targetsFor('white-queen')).toContain('7,2')
    expect(targetsFor('white-rook')).toContain('0,7')
    expect(targetsFor('white-bishop')).toContain('5,5')
    expect(targetsFor('white-knight')).toEqual(expect.arrayContaining(['0,4', '2,4', '3,3']))
    expect(targetsFor('white-pawn')).toEqual(expect.arrayContaining(['6,2', '6,3']))
  })

  it('stops sliding pieces at the first occupied square', () => {
    const state = createGameState('blocking-game', createBoard(topology, [
      { piece: createPiece('white-king', PIECE_TYPES.KING, 'white'), position: createPosition(4, 7) },
      { piece: createPiece('white-rook', PIECE_TYPES.ROOK, 'white'), position: createPosition(0, 0) },
      { piece: createPiece('white-pawn', PIECE_TYPES.PAWN, 'white'), position: createPosition(0, 3) },
      { piece: createPiece('black-king', PIECE_TYPES.KING, 'black'), position: createPosition(7, 7) }
    ]), ['white', 'black'], 'white')
    const rookMoves = legalMoves(rules, state).filter((move) => move.pieceId === 'white-rook')

    expect(rookMoves.map((move) => move.to.coords.join(','))).toEqual(expect.arrayContaining(['0,1', '0,2', '1,0', '7,0']))
    expect(rookMoves.some((move) => move.to.coords.join(',') === '0,4')).toBe(false)
  })
})

describe('FideChessRuleSet stage 2 king safety', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)

  const position = (file: number, rank: number) => createPosition(file, rank)
  const stateWith = (
    ...pieces: Array<[string, string, string, number, number]>
  ) => {
    const placed = pieces.map(([id, type, owner, file, rank]) => ({
      piece: createPiece(id, type, owner),
      position: position(file, rank),
    }))
    return createGameState(
      'check-game',
      createBoard(topology, placed),
      ['white', 'black'],
      'white'
    )
  }

  it('detects a rook attack on the king', () => {
    const state = stateWith(
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['black-king', PIECE_TYPES.KING, 'black', 0, 7],
      ['black-rook', PIECE_TYPES.ROOK, 'black', 4, 7]
    )

    expect(rules.isInCheck(state, 'white')).toBe(true)
    expect(rules.isSquareAttacked(state, position(4, 0), 'black')).toBe(true)
  })

  it('rejects a move that exposes the own king to a sliding attack', () => {
    const state = stateWith(
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['white-rook', PIECE_TYPES.ROOK, 'white', 4, 1],
      ['black-king', PIECE_TYPES.KING, 'black', 0, 7],
      ['black-rook', PIECE_TYPES.ROOK, 'black', 4, 7]
    )

    const moves = legalMoves(rules, state)
    expect(moves.some((move) => move.pieceId === 'white-rook' && move.to.coords[0] !== 4)).toBe(false)
  })

  it('never generates a move that captures the opposing king', () => {
    const state = stateWith(
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['black-king', PIECE_TYPES.KING, 'black', 4, 7],
      ['white-rook', PIECE_TYPES.ROOK, 'white', 4, 6]
    )

    expect(
      legalMoves(rules, state).some(
        (move) => move.to.coords[0] === 4 && move.to.coords[1] === 7
      )
    ).toBe(false)
  })

  it('allows only king responses in a double check', () => {
    const state = stateWith(
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['white-rook', PIECE_TYPES.ROOK, 'white', 2, 1],
      ['black-king', PIECE_TYPES.KING, 'black', 0, 7],
      ['black-rook', PIECE_TYPES.ROOK, 'black', 4, 7],
      ['black-bishop', PIECE_TYPES.BISHOP, 'black', 1, 3]
    )

    const moves = legalMoves(rules, state)
    expect(rules.isInCheck(state, 'white')).toBe(true)
    expect(moves.every((move) => move.pieceId === 'white-king')).toBe(true)
  })

  it('keeps a pinned piece from moving off the attack line', () => {
    const state = stateWith(
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['white-knight', PIECE_TYPES.KNIGHT, 'white', 4, 1],
      ['black-king', PIECE_TYPES.KING, 'black', 0, 7],
      ['black-rook', PIECE_TYPES.ROOK, 'black', 4, 7]
    )

    expect(
      legalMoves(rules, state).some((move) => move.pieceId === 'white-knight')
    ).toBe(false)
  })
})

describe('FideChessRuleSet promotion', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)

  it('generates four promotion choices and replaces the pawn', () => {
    const board = createBoard(topology, [
      {
        piece: createPiece('white-king', PIECE_TYPES.KING, 'white'),
        position: createPosition(4, 0),
      },
      {
        piece: createPiece('black-king', PIECE_TYPES.KING, 'black'),
        position: createPosition(4, 7),
      },
      {
        piece: createPiece('white-pawn', PIECE_TYPES.PAWN, 'white'),
        position: createPosition(0, 6),
      },
    ])
    const state = createGameState(
      'promotion-game',
      board,
      ['white', 'black'],
      'white'
    )
    const moves = legalMoves(rules, state).filter(
      (move) => move.pieceId === 'white-pawn'
    )

    expect(moves).toHaveLength(4)
    expect(
      moves.map((move) => (move.metadata as { promotion?: string }).promotion)
    ).toEqual([
      PIECE_TYPES.QUEEN,
      PIECE_TYPES.ROOK,
      PIECE_TYPES.BISHOP,
      PIECE_TYPES.KNIGHT,
    ])

    const queenMove = moves.find(
      (move) =>
        (move.metadata as { promotion?: string }).promotion ===
        PIECE_TYPES.QUEEN
    )
    expect(queenMove).toBeDefined()
    if (!queenMove) return
    const outcome = playMove(rules, state, queenMove)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(getPieceAt(outcome.state.board, createPosition(0, 7))?.type).toBe(
      PIECE_TYPES.QUEEN
    )
    expect(outcome.state.board.pieces.get('white-pawn')?.type).toBe(
      PIECE_TYPES.QUEEN
    )
  })
})

describe('FideChessRuleSet en passant', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)

  it('creates an en passant target after a double pawn move', () => {
    const state = rules.createInitialState(
      'double-step-game',
      ['white', 'black'],
      topology
    )
    const move = legalMoves(rules, state).find(
      (candidate) =>
        candidate.pieceId === 'p1-pawn-4' && candidate.to.coords[1] === 3
    )
    expect(move).toBeDefined()
    if (!move) return
    const outcome = playMove(rules, state, move)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(
      (
        outcome.state.metadata as {
          enPassantTarget?: { coords: readonly number[] }
        }
      ).enPassantTarget?.coords
    ).toEqual([4, 2])
  })

  it('captures the adjacent pawn and expires the target after one move', () => {
    const board = createBoard(topology, [
      {
        piece: createPiece('white-king', PIECE_TYPES.KING, 'white'),
        position: createPosition(4, 0),
      },
      {
        piece: createPiece('black-king', PIECE_TYPES.KING, 'black'),
        position: createPosition(4, 7),
      },
      {
        piece: createPiece('white-pawn', PIECE_TYPES.PAWN, 'white'),
        position: createPosition(4, 4),
      },
      {
        piece: createPiece('black-pawn', PIECE_TYPES.PAWN, 'black'),
        position: createPosition(3, 4),
      },
    ])
    const state = createGameState(
      'en-passant-game',
      board,
      ['white', 'black'],
      'white',
      {
        castlingRights: new Set(),
        enPassantTarget: createPosition(3, 5),
        halfmoveClock: 0,
        positionHistory: [],
      }
    )
    const move = legalMoves(rules, state).find(
      (candidate) =>
        candidate.metadata &&
        (candidate.metadata as { kind?: string }).kind === 'en-passant'
    )
    expect(move).toBeDefined()
    if (!move) return
    const outcome = playMove(rules, state, move)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(getPieceAt(outcome.state.board, createPosition(3, 5))?.id).toBe(
      'white-pawn'
    )
    expect(
      getPieceAt(outcome.state.board, createPosition(3, 4))
    ).toBeUndefined()
    expect(outcome.state.captured.map((piece) => piece.id)).toEqual([
      'black-pawn',
    ])
    expect(
      (outcome.state.metadata as { enPassantTarget?: unknown }).enPassantTarget
    ).toBeUndefined()
  })
})

describe('FideChessRuleSet castling', () => {
  const rules = new FideChessRuleSet()
  const topology = new RectangularTopology(8, 8)

  const castleState = (
    extra: Array<[string, string, string, number, number]> = []
  ) => {
    const pieces: Array<[string, string, string, number, number]> = [
      ['white-king', PIECE_TYPES.KING, 'white', 4, 0],
      ['white-rook-h', PIECE_TYPES.ROOK, 'white', 7, 0],
      ['white-rook-a', PIECE_TYPES.ROOK, 'white', 0, 0],
      ['black-king', PIECE_TYPES.KING, 'black', 4, 7],
      ...extra,
    ]
    return createGameState(
      'castling-game',
      createBoard(
        topology,
        pieces.map(([id, type, owner, file, rank]) => ({
          piece: createPiece(id, type, owner),
          position: createPosition(file, rank),
        }))
      ),
      ['white', 'black'],
      'white',
      {
        castlingRights: new Set(['K', 'Q']),
        halfmoveClock: 0,
        positionHistory: [],
      }
    )
  }

  it('moves the king and rook on king-side castling', () => {
    const state = castleState()
    const move = legalMoves(rules, state).find(
      (candidate) =>
        (candidate.metadata as { kind?: string }).kind === 'castle' &&
        (candidate.metadata as { side?: string }).side === 'king'
    )
    expect(move).toBeDefined()
    if (!move) return
    const outcome = playMove(rules, state, move)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(getPieceAt(outcome.state.board, createPosition(6, 0))?.id).toBe(
      'white-king'
    )
    expect(getPieceAt(outcome.state.board, createPosition(5, 0))?.id).toBe(
      'white-rook-h'
    )
    expect(
      (
        outcome.state.metadata as { castlingRights: Set<string> }
      ).castlingRights.has('K')
    ).toBe(false)
  })

  it('allows queen-side castling only when the king path is safe', () => {
    const state = castleState([['black-rook', PIECE_TYPES.ROOK, 'black', 3, 7]])
    const moves = legalMoves(rules, state).filter(
      (candidate) => (candidate.metadata as { kind?: string }).kind === 'castle'
    )
    expect(
      moves.some(
        (move) => (move.metadata as { side?: string }).side === 'queen'
      )
    ).toBe(false)
    expect(
      moves.some((move) => (move.metadata as { side?: string }).side === 'king')
    ).toBe(true)
  })

  it('rejects castling through an attacked transit square', () => {
    const state = castleState([['black-rook', PIECE_TYPES.ROOK, 'black', 5, 7]])
    expect(
      legalMoves(rules, state).some(
        (move) => (move.metadata as { kind?: string }).kind === 'castle' &&
          (move.metadata as { side?: string }).side === 'king'
      )
    ).toBe(false)
  })

  it('rejects castling when the right or rook is missing', () => {
    const withoutRight = createGameState('no-right-game', createBoard(topology, [
      { piece: createPiece('white-king', PIECE_TYPES.KING, 'white'), position: createPosition(4, 0) },
      { piece: createPiece('white-rook', PIECE_TYPES.ROOK, 'white'), position: createPosition(7, 0) },
      { piece: createPiece('black-king', PIECE_TYPES.KING, 'black'), position: createPosition(4, 7) }
    ]), ['white', 'black'], 'white', { castlingRights: new Set(), halfmoveClock: 0, positionHistory: [] })
    const withoutRook = createGameState('no-rook-game', createBoard(topology, [
      { piece: createPiece('white-king', PIECE_TYPES.KING, 'white'), position: createPosition(4, 0) },
      { piece: createPiece('black-king', PIECE_TYPES.KING, 'black'), position: createPosition(4, 7) }
    ]), ['white', 'black'], 'white', { castlingRights: new Set(['K']), halfmoveClock: 0, positionHistory: [] })

    expect(legalMoves(rules, withoutRight).some((move) => (move.metadata as { kind?: string }).kind === 'castle')).toBe(false)
    expect(legalMoves(rules, withoutRook).some((move) => (move.metadata as { kind?: string }).kind === 'castle')).toBe(false)
  })
})

describe('FideChessRuleSet halfmove clock', () => {
  it('increments on a quiet move and resets after a pawn move or capture', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'halfmove-game',
      ['white', 'black'],
      topology
    )
    const quietMove = legalMoves(rules, state).find(
      (move) => move.pieceId === 'p1-knight-1' && move.to.coords[0] === 2
    )
    expect(quietMove).toBeDefined()
    if (!quietMove) return
    const afterQuiet = playMove(rules, state, quietMove)
    expect(afterQuiet.ok).toBe(true)
    if (!afterQuiet.ok) return
    expect(
      (afterQuiet.state.metadata as { halfmoveClock: number }).halfmoveClock
    ).toBe(1)

    const pawnMove = legalMoves(rules, afterQuiet.state).find(
      (move) => move.pieceId === 'p2-pawn-4' && move.to.coords[1] === 4
    )
    expect(pawnMove).toBeDefined()
    if (!pawnMove) return
    const afterPawn = playMove(rules, afterQuiet.state, pawnMove)
    expect(afterPawn.ok).toBe(true)
    if (!afterPawn.ok) return
    expect(
      (afterPawn.state.metadata as { halfmoveClock: number }).halfmoveClock
    ).toBe(0)
  })
})

describe('FideChessRuleSet position keys', () => {
  it('creates a canonical key without piece ids and records it in history', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'position-key-game',
      ['white', 'black'],
      topology
    )

    expect(rules.positionKey(state)).toBe(
      (state.metadata as { positionHistory: readonly string[] })
        .positionHistory[0]
    )

    const renamedBoard = createBoard(
      topology,
      [...state.board.cells.values()]
        .filter((cell) => cell.piece)
        .map((cell) => ({
          piece: createPiece(
            `renamed-${cell.piece!.id}`,
            cell.piece!.type,
            cell.piece!.owner
          ),
          position: cell.position,
        }))
    )
    const renamedState = createGameState(
      'different-id',
      renamedBoard,
      ['white', 'black'],
      'white',
      state.metadata
    )
    expect(rules.positionKey(state)).toBe(rules.positionKey(renamedState))

    const move = legalMoves(rules, state)[0]
    const outcome = playMove(rules, state, move)
    expect(outcome.ok).toBe(true)
    if (!outcome.ok) return
    expect(
      (outcome.state.metadata as { positionHistory: readonly string[] })
        .positionHistory
    ).toHaveLength(2)
  })

  it('detects three occurrences of the current position without auto-finishing', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'repetition-game',
      ['white', 'black'],
      topology
    )
    const key = rules.positionKey(state)
    const repeated = createGameState(
      'repetition-game',
      state.board,
      ['white', 'black'],
      'white',
      {
        ...(state.metadata as Record<string, unknown>),
        positionHistory: [key, key, key],
      }
    )

    expect(rules.isThreefoldRepetition(repeated)).toBe(true)
    expect(rules.checkGameOver(repeated)).toBeNull()
  })

  it('detects five occurrences for an external automatic-draw policy', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'fivefold-game',
      ['white', 'black'],
      topology
    )
    const key = rules.positionKey(state)
    const repeated = createGameState(
      'fivefold-game',
      state.board,
      ['white', 'black'],
      'white',
      {
        ...(state.metadata as Record<string, unknown>),
        positionHistory: [key, key, key, key, key],
      }
    )

    expect(rules.isFivefoldRepetition(repeated)).toBe(true)
    expect(rules.checkGameOver(repeated)).toBeNull()
  })
})

describe('FideChessRuleSet move-count policies', () => {
  it('exposes 50- and 75-move thresholds without ending the game', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'move-count-game',
      ['white', 'black'],
      topology
    )
    const with100 = createGameState(
      'move-count-game',
      state.board,
      ['white', 'black'],
      'white',
      {
        ...(state.metadata as Record<string, unknown>),
        halfmoveClock: 100,
      }
    )
    const with150 = createGameState(
      'move-count-game',
      state.board,
      ['white', 'black'],
      'white',
      {
        ...(state.metadata as Record<string, unknown>),
        halfmoveClock: 150,
      }
    )

    expect(rules.isFiftyMoveClaimable(with100)).toBe(true)
    expect(rules.isSeventyFiveMoveAutomatic(with100)).toBe(false)
    expect(rules.isFiftyMoveClaimable(with150)).toBe(true)
    expect(rules.isSeventyFiveMoveAutomatic(with150)).toBe(true)
    expect(rules.checkGameOver(with150)).toBeNull()
  })
})

describe('Fide state and formats', () => {
  it('round-trips FEN metadata including castling and en passant', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const fen = 'r3k2r/8/8/3pP3/8/8/8/R3K2R b KQkq d3 17 42'
    const state = rules.fromFen(fen, 'fen-metadata-game', ['white', 'black'], topology)

    expect(rules.toFen(state)).toBe(fen)
    expect((state.metadata as { halfmoveClock: number }).halfmoveClock).toBe(17)
    expect((state.metadata as { fullmoveNumber: number }).fullmoveNumber).toBe(42)
    expect((state.metadata as { enPassantTarget?: { coords: readonly number[] } }).enPassantTarget?.coords).toEqual([3, 2])
  })

  it('updates fullmove number and expires en passant after a non-double-step move', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState('move-number-game', ['white', 'black'], topology)
    const whiteMove = legalMoves(rules, state).find((move) => move.pieceId === 'p1-pawn-4' && move.to.coords[1] === 3)

    expect(whiteMove).toBeDefined()
    if (!whiteMove) return
    const afterWhite = playMove(rules, state, whiteMove)
    expect(afterWhite.ok).toBe(true)
    if (!afterWhite.ok) return
    expect((afterWhite.state.metadata as { fullmoveNumber: number }).fullmoveNumber).toBe(1)

    const blackMove = legalMoves(rules, afterWhite.state).find((move) => move.pieceId === 'p2-knight-1')
    expect(blackMove).toBeDefined()
    if (!blackMove) return
    const afterBlack = playMove(rules, afterWhite.state, blackMove)
    expect(afterBlack.ok).toBe(true)
    if (!afterBlack.ok) return
    expect((afterBlack.state.metadata as { fullmoveNumber: number }).fullmoveNumber).toBe(2)
    expect((afterBlack.state.metadata as { enPassantTarget?: unknown }).enPassantTarget).toBeUndefined()
  })

  it('rejects malformed FEN and unsupported serialized state versions', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)

    expect(() => rules.fromFen('8/8/8/8/8/8/8/8 w - - 0', 'bad-fen', ['white', 'black'], topology)).toThrow()
    expect(() => rules.fromFen('9/8/8/8/8/8/8/8 w - - 0 1', 'bad-rank', ['white', 'black'], topology)).toThrow()
    expect(() => deserializeFideState('{"version":999}', topology)).toThrow('Unsupported FIDE state version')
    expect(() => deserializeFideState('{not-json}', topology)).toThrow()
  })
})

describe('Fide board invariants', () => {
  it('keeps cells and pieces synchronized after legal moves', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    let state = rules.createInitialState('invariant-game', ['white', 'black'], topology)

    const assertBoardInvariants = () => {
      expect(validateBoard(state.board)).toEqual([])
      expect(state.board.cells.size).toBe(64)
      for (const cell of state.board.cells.values()) {
        expect(state.board.topology.isValidPosition(cell.position)).toBe(true)
        if (cell.piece) expect(state.board.pieces.get(cell.piece.id)).toBe(cell.piece)
      }
      for (const [pieceId, piece] of state.board.pieces) {
        expect([...state.board.cells.values()].some((cell) => cell.piece?.id === pieceId)).toBe(true)
        expect(piece.id).toBe(pieceId)
      }
    }

    assertBoardInvariants()
    for (const whiteMove of legalMoves(rules, state)) {
      const afterWhite = playMove(rules, state, whiteMove)
      expect(afterWhite.ok).toBe(true)
      if (!afterWhite.ok) continue
      state = afterWhite.state
      assertBoardInvariants()
      break
    }
    for (const blackMove of legalMoves(rules, state)) {
      const afterBlack = playMove(rules, state, blackMove)
      expect(afterBlack.ok).toBe(true)
      if (!afterBlack.ok) continue
      state = afterBlack.state
      assertBoardInvariants()
      break
    }
  })
})

describe('FideChessRuleSet move authenticity', () => {
  it('rejects forged move ids and metadata', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const state = rules.createInitialState(
      'forged-move-game',
      ['white', 'black'],
      topology
    )
    const legalMove = legalMoves(rules, state).find(
      (move) => move.pieceId === 'p1-pawn-4' && move.to.coords[1] === 3
    )

    expect(legalMove).toBeDefined()
    if (!legalMove) return

    const forgedId = { ...legalMove, id: 'forged-id' }
    const forgedMetadata = {
      ...legalMove,
      metadata: { kind: 'castle', side: 'king' },
    }

    expect(playMove(rules, state, forgedId).ok).toBe(false)
    expect(playMove(rules, state, forgedMetadata).ok).toBe(false)
  })
})

describe('FideGame facade', () => {
  it('owns transitions and supports undo/restart without exposing UI internals', () => {
    const game = new FideGame({
      gameId: 'facade-game',
      players: ['alice', 'bob'],
    })
    const initial = game.state
    const move = game.legalMoves.find(
      (candidate) =>
        candidate.pieceId === 'p1-pawn-4' && candidate.to.coords[1] === 3
    )

    expect(move).toBeDefined()
    expect(game.movesForPiece('p1-pawn-4')).toHaveLength(2)
    if (!move) return
    expect(game.play(move).ok).toBe(true)
    expect(game.state.currentPlayer).toBe('bob')
    expect(game.undo()).toBe(true)
    expect(game.state).toBe(initial)
    game.restart()
    expect(game.state.moveHistory).toHaveLength(0)
  })

  it('rejects an illegal move without changing the state or undo history', () => {
    const game = new FideGame({
      gameId: 'rejected-move-game',
      players: ['alice', 'bob'],
    })
    const initial = game.state
    const illegalMove = {
      id: 'illegal',
      pieceId: 'p1-pawn-4',
      from: createPosition(4, 1),
      to: createPosition(4, 4),
    } as Move

    const outcome = game.play(illegalMove)

    expect(outcome.ok).toBe(false)
    expect(game.state).toBe(initial)
    expect(game.canUndo).toBe(false)
  })

  it('exports and imports FEN through the facade', () => {
    const game = new FideGame({
      gameId: 'fen-game',
      players: ['white', 'black'],
    })
    const initialFen = game.toFen()
    expect(initialFen).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    )
    expect(game.play(game.legalMoves[0]).ok).toBe(true)
    expect(game.canUndo).toBe(true)
    game.loadFen('8/8/8/8/8/8/4K3/7k w - - 12 34')
    expect(game.toFen()).toBe('8/8/8/8/8/8/4K3/7k w - - 12 34')
    expect(game.canUndo).toBe(false)
  })

  it('round-trips a complete state through stable serialization', () => {
    const game = new FideGame({
      gameId: 'serialization-game',
      players: ['white', 'black'],
    })
    game.play(game.legalMoves[0])
    const serialized = game.serialize()
    const restored = new FideGame({
      gameId: 'restored-game',
      players: ['white', 'black'],
    })
    restored.loadSerialized(serialized)

    expect(restored.serialize()).toBe(serialized)
    expect(restored.state.moveHistory).toHaveLength(1)
    expect(restored.canUndo).toBe(false)
  })

  it('starts a new snapshot history after restart', () => {
    const game = new FideGame({
      gameId: 'restart-game',
      players: ['white', 'black'],
    })
    expect(game.play(game.legalMoves[0]).ok).toBe(true)
    expect(game.canUndo).toBe(true)

    game.restart()

    expect(game.toFen()).toBe(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
    )
    expect(game.state.moveHistory).toHaveLength(0)
    expect(game.canUndo).toBe(false)
  })

  it('restores the previous immutable snapshot with undo', () => {
    const game = new FideGame({
      gameId: 'undo-game',
      players: ['white', 'black'],
    })
    const initialFen = game.toFen()
    const move = game.legalMoves[0]

    expect(game.play(move).ok).toBe(true)
    expect(game.toFen()).not.toBe(initialFen)
    expect(game.undo()).toBe(true)

    expect(game.toFen()).toBe(initialFen)
    expect(game.state.moveHistory).toHaveLength(0)
    expect(game.undo()).toBe(false)
  })
})

describe('FideChessRuleSet checkmate', () => {
  it('finishes the game when the side to move has no legal response', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const board = createBoard(topology, [
      {
        piece: createPiece('white-king', PIECE_TYPES.KING, 'white'),
        position: createPosition(5, 5),
      },
      {
        piece: createPiece('white-queen', PIECE_TYPES.QUEEN, 'white'),
        position: createPosition(6, 6),
      },
      {
        piece: createPiece('black-king', PIECE_TYPES.KING, 'black'),
        position: createPosition(7, 7),
      },
    ])
    const state = createGameState(
      'mate-game',
      board,
      ['white', 'black'],
      'black'
    )

    expect(rules.isInCheck(state, 'black')).toBe(true)
    expect(rules.generateMoves(state, 'black')).toHaveLength(0)
    expect(rules.checkGameOver(state)).toEqual({
      winner: 'white',
      reason: 'checkmate',
    })
  })

  it('finishes the game as a draw on stalemate', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const board = createBoard(topology, [
      {
        piece: createPiece('white-king', PIECE_TYPES.KING, 'white'),
        position: createPosition(5, 6),
      },
      {
        piece: createPiece('white-queen', PIECE_TYPES.QUEEN, 'white'),
        position: createPosition(6, 5),
      },
      {
        piece: createPiece('black-king', PIECE_TYPES.KING, 'black'),
        position: createPosition(7, 7),
      },
    ])
    const state = createGameState(
      'stalemate-game',
      board,
      ['white', 'black'],
      'black'
    )

    expect(rules.isInCheck(state, 'black')).toBe(false)
    expect(rules.generateMoves(state, 'black')).toHaveLength(0)
    expect(rules.checkGameOver(state)).toEqual({
      draw: true,
      reason: 'stalemate',
    })
  })

  it('detects insufficient material without treating two bishops as automatically drawn', () => {
    const rules = new FideChessRuleSet()
    const topology = new RectangularTopology(8, 8)
    const makeState = (
      ...pieces: Array<[string, string, string, number, number]>
    ) =>
      createGameState(
        'material-game',
        createBoard(
          topology,
          pieces.map(([id, type, owner, file, rank]) => ({
            piece: createPiece(id, type, owner),
            position: createPosition(file, rank),
          }))
        ),
        ['white', 'black'],
        'white'
      )

    expect(
      rules.isInsufficientMaterial(
        makeState(
          ['wk', PIECE_TYPES.KING, 'white', 4, 0],
          ['bk', PIECE_TYPES.KING, 'black', 4, 7]
        )
      )
    ).toBe(true)
    expect(
      rules.isInsufficientMaterial(
        makeState(
          ['wk', PIECE_TYPES.KING, 'white', 4, 0],
          ['wb', PIECE_TYPES.BISHOP, 'white', 2, 2],
          ['bk', PIECE_TYPES.KING, 'black', 4, 7]
        )
      )
    ).toBe(true)
    expect(
      rules.isInsufficientMaterial(
        makeState(
          ['wk', PIECE_TYPES.KING, 'white', 4, 0],
          ['wb', PIECE_TYPES.BISHOP, 'white', 2, 2],
          ['bb', PIECE_TYPES.BISHOP, 'black', 5, 7],
          ['bk', PIECE_TYPES.KING, 'black', 4, 7]
        )
      )
    ).toBe(true)
    expect(
      rules.isInsufficientMaterial(
        makeState(
          ['wk', PIECE_TYPES.KING, 'white', 4, 0],
          ['wb1', PIECE_TYPES.BISHOP, 'white', 2, 2],
          ['wb2', PIECE_TYPES.BISHOP, 'white', 5, 2],
          ['bk', PIECE_TYPES.KING, 'black', 4, 7]
        )
      )
    ).toBe(false)
  })
})
