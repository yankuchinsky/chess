import {
  Board,
  EntityId,
  GameResult,
  GameState,
  Move,
  MoveEffect,
  Piece,
  PieceDefinition,
  PlayerId,
  Position,
  RuleSet,
  Topology,
  applyEffect,
  createBoard,
  createGameState,
  createMove,
  createPiece,
  getPieceAt,
  getPositionOf,
  movePieceOnBoard
} from '@chess-kernel/core';

export const PIECE_TYPES = {
  KING: 'king',
  QUEEN: 'queen',
  ROOK: 'rook',
  BISHOP: 'bishop',
  KNIGHT: 'knight',
  PAWN: 'pawn'
} as const;

export type FidePieceType = (typeof PIECE_TYPES)[keyof typeof PIECE_TYPES];
export type CastlingRight = 'K' | 'Q' | 'k' | 'q';

export interface FideStateMetadata {
  readonly castlingRights: ReadonlySet<CastlingRight>;
  readonly enPassantTarget?: Position;
  readonly halfmoveClock: number;
  readonly positionHistory: readonly string[];
}

export interface FideMoveMetadata {
  readonly kind: 'normal' | 'castle' | 'en-passant' | 'promotion';
  readonly promotion?: Exclude<FidePieceType, 'king' | 'pawn'>;
  readonly capturedPieceId?: EntityId;
}

const definitions: readonly PieceDefinition[] = [
  { type: PIECE_TYPES.KING, name: 'King', value: 0 },
  { type: PIECE_TYPES.QUEEN, name: 'Queen', value: 9 },
  { type: PIECE_TYPES.ROOK, name: 'Rook', value: 5 },
  { type: PIECE_TYPES.BISHOP, name: 'Bishop', value: 3 },
  { type: PIECE_TYPES.KNIGHT, name: 'Knight', value: 3 },
  { type: PIECE_TYPES.PAWN, name: 'Pawn', value: 1 }
];

const backRank: readonly FidePieceType[] = [
  PIECE_TYPES.ROOK,
  PIECE_TYPES.KNIGHT,
  PIECE_TYPES.BISHOP,
  PIECE_TYPES.QUEEN,
  PIECE_TYPES.KING,
  PIECE_TYPES.BISHOP,
  PIECE_TYPES.KNIGHT,
  PIECE_TYPES.ROOK
];

type Delta = readonly [number, number];
const pos = (file: number, rank: number): Position => ({ coords: [file, rank] });
const inside = (file: number, rank: number): boolean => file >= 0 && file < 8 && rank >= 0 && rank < 8;

const KNIGHT_DELTAS: readonly Delta[] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING_DELTAS: readonly Delta[] = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const BISHOP_DELTAS: readonly Delta[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK_DELTAS: readonly Delta[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const QUEEN_DELTAS: readonly Delta[] = [...BISHOP_DELTAS, ...ROOK_DELTAS];

export class FideChessRuleSet implements RuleSet {
  readonly id = 'fide-chess';
  readonly name = 'FIDE Chess';
  readonly playerCount = 2;
  readonly requiredTopology = 'rect-8x8';
  readonly pieceDefinitions = definitions;

  createInitialState(gameId: EntityId, players: readonly PlayerId[], topology: Topology): GameState {
    if (players.length !== 2 || players[0] === players[1]) {
      throw new Error('FIDE chess requires two distinct players');
    }
    if (topology.id !== this.requiredTopology || topology.dimensions !== 2) {
      throw new Error('FIDE chess requires an 8x8 topology');
    }

    const placed: { piece: Piece; position: Position }[] = [];
    const add = (id: string, type: FidePieceType, owner: PlayerId, file: number, rank: number) => {
      placed.push({ piece: createPiece(id, type, owner), position: pos(file, rank) });
    };

    for (let file = 0; file < 8; file++) {
      add(`p1-pawn-${file}`, PIECE_TYPES.PAWN, players[0], file, 1);
      add(`p2-pawn-${file}`, PIECE_TYPES.PAWN, players[1], file, 6);
      add(`p1-${backRank[file]}-${file}`, backRank[file], players[0], file, 0);
      add(`p2-${backRank[file]}-${file}`, backRank[file], players[1], file, 7);
    }

    return createGameState(gameId, createBoard(topology, placed), players, players[0], {
      castlingRights: new Set<CastlingRight>(['K', 'Q', 'k', 'q']),
      halfmoveClock: 0,
      positionHistory: []
    });
  }

  generateMoves(state: GameState, player: PlayerId): readonly Move[] {
    if (state.currentPlayer !== player || !state.players.includes(player)) return [];

    const moves: Move[] = [];
    for (const [pieceId, piece] of state.board.pieces) {
      if (piece.owner !== player) continue;
      const from = getPositionOf(state.board, pieceId);
      if (!from) continue;

      for (const to of this.generateTargets(state, piece, from)) {
        const captured = getPieceAt(state.board, to);
        const metadata: FideMoveMetadata = { kind: 'normal', capturedPieceId: captured?.id };
        moves.push(createMove(this.moveId(pieceId, from, to), pieceId, from, to, metadata));
      }
    }
    return Object.freeze(moves.filter((move) => !this.leavesKingInCheck(state, move, player)));
  }

  resolveMove(state: GameState, move: Move): MoveEffect | null {
    const piece = state.board.pieces.get(move.pieceId);
    if (!piece || !getPositionOf(state.board, move.pieceId)) return null;

    const mutation = movePieceOnBoard(state.board, move.pieceId, move.to);
    if (!mutation) return null;

    const previous = state.metadata as FideStateMetadata | undefined;
    const captured = mutation.captured ? [mutation.captured] : [];
    return {
      board: mutation.board,
      captured,
      metadata: {
        castlingRights: previous?.castlingRights ?? new Set<CastlingRight>(),
        halfmoveClock: piece.type === PIECE_TYPES.PAWN || captured.length > 0 ? 0 : (previous?.halfmoveClock ?? 0) + 1,
        positionHistory: previous?.positionHistory ?? []
      },
      resetsPlyCounter: piece.type === PIECE_TYPES.PAWN || captured.length > 0
    };
  }

  checkGameOver(_state: GameState): GameResult | null {
    return null;
  }

  /** Returns whether the given player's king is attacked in this position. */
  isInCheck(state: GameState, player: PlayerId): boolean {
    const king = [...state.board.pieces.values()].find(
      (piece) => piece.owner === player && piece.type === PIECE_TYPES.KING
    );
    if (!king) return true;
    const kingPosition = getPositionOf(state.board, king.id);
    if (!kingPosition) return true;

    return [...state.board.pieces.values()].some((piece) => {
      if (piece.owner === player) return false;
      const from = getPositionOf(state.board, piece.id);
      return from ? this.attacks(state, piece, from, kingPosition) : false;
    });
  }

  /** Returns whether a square is attacked by a player. */
  isSquareAttacked(state: GameState, target: Position, byPlayer: PlayerId): boolean {
    return [...state.board.pieces.values()].some((piece) => {
      if (piece.owner !== byPlayer) return false;
      const from = getPositionOf(state.board, piece.id);
      return from ? this.attacks(state, piece, from, target) : false;
    });
  }

  private leavesKingInCheck(state: GameState, move: Move, player: PlayerId): boolean {
    const effect = this.resolveMove(state, move);
    if (!effect) return true;
    const nextState = applyEffect(state, move, effect);
    return this.isInCheck(nextState, player);
  }

  private attacks(state: GameState, piece: Piece, from: Position, target: Position): boolean {
    const [file, rank] = from.coords;
    const [targetFile, targetRank] = target.coords;
    const fileDelta = targetFile - file;
    const rankDelta = targetRank - rank;

    if (piece.type === PIECE_TYPES.PAWN) {
      const direction = piece.owner === state.players[0] ? 1 : -1;
      return rankDelta === direction && Math.abs(fileDelta) === 1;
    }
    if (piece.type === PIECE_TYPES.KNIGHT) {
      return (Math.abs(fileDelta) === 1 && Math.abs(rankDelta) === 2) ||
        (Math.abs(fileDelta) === 2 && Math.abs(rankDelta) === 1);
    }
    if (piece.type === PIECE_TYPES.KING) {
      return Math.max(Math.abs(fileDelta), Math.abs(rankDelta)) === 1;
    }

    const diagonal = Math.abs(fileDelta) === Math.abs(rankDelta) && fileDelta !== 0;
    const straight = (fileDelta === 0) !== (rankDelta === 0);
    const slidesDiagonally = piece.type === PIECE_TYPES.BISHOP || piece.type === PIECE_TYPES.QUEEN;
    const slidesStraight = piece.type === PIECE_TYPES.ROOK || piece.type === PIECE_TYPES.QUEEN;
    if ((diagonal && !slidesDiagonally) || (straight && !slidesStraight) || (!diagonal && !straight)) return false;

    const fileStep = Math.sign(fileDelta);
    const rankStep = Math.sign(rankDelta);
    const distance = Math.max(Math.abs(fileDelta), Math.abs(rankDelta));
    for (let step = 1; step < distance; step++) {
      if (getPieceAt(state.board, pos(file + fileStep * step, rank + rankStep * step))) return false;
    }
    return true;
  }

  private generateTargets(state: GameState, piece: Piece, from: Position): Position[] {
    const [file, rank] = from.coords;
    if (piece.type === PIECE_TYPES.PAWN) return this.generatePawnTargets(state, piece, file, rank);

    const deltas = this.deltasFor(piece.type);
    const sliding = piece.type === PIECE_TYPES.BISHOP || piece.type === PIECE_TYPES.ROOK || piece.type === PIECE_TYPES.QUEEN;
    const targets: Position[] = [];

    for (const [fileDelta, rankDelta] of deltas) {
      const maxSteps = sliding ? 7 : 1;
      for (let step = 1; step <= maxSteps; step++) {
        const targetFile = file + fileDelta * step;
        const targetRank = rank + rankDelta * step;
        if (!inside(targetFile, targetRank)) break;

        const target = pos(targetFile, targetRank);
        const occupant = getPieceAt(state.board, target);
        if (!occupant) targets.push(target);
        else {
          if (occupant.owner !== piece.owner && occupant.type !== PIECE_TYPES.KING) targets.push(target);
          break;
        }
      }
    }
    return targets;
  }

  private generatePawnTargets(state: GameState, piece: Piece, file: number, rank: number): Position[] {
    const movesUp = piece.owner === state.players[0];
    const direction = movesUp ? 1 : -1;
    const startRank = movesUp ? 1 : 6;
    const targets: Position[] = [];

    const oneStep = rank + direction;
    if (inside(file, oneStep) && !getPieceAt(state.board, pos(file, oneStep))) {
      targets.push(pos(file, oneStep));
      const twoStep = rank + direction * 2;
      if (rank === startRank && !getPieceAt(state.board, pos(file, twoStep))) targets.push(pos(file, twoStep));
    }

    for (const fileDelta of [-1, 1]) {
      const targetFile = file + fileDelta;
      if (!inside(targetFile, oneStep)) continue;
      const target = getPieceAt(state.board, pos(targetFile, oneStep));
      if (target && target.owner !== piece.owner) targets.push(pos(targetFile, oneStep));
    }
    return targets;
  }

  private deltasFor(type: string): readonly Delta[] {
    switch (type) {
      case PIECE_TYPES.KNIGHT: return KNIGHT_DELTAS;
      case PIECE_TYPES.KING: return KING_DELTAS;
      case PIECE_TYPES.BISHOP: return BISHOP_DELTAS;
      case PIECE_TYPES.ROOK: return ROOK_DELTAS;
      case PIECE_TYPES.QUEEN: return QUEEN_DELTAS;
      default: return [];
    }
  }

  private moveId(pieceId: EntityId, from: Position, to: Position): string {
    return `${pieceId}:${from.coords.join(',')}:${to.coords.join(',')}`;
  }
}

export const fideChess = new FideChessRuleSet();
