import { Board, EntityId, GameResult, GameState, Move, MoveEffect, Piece, PieceDefinition, PlayerId, Position, RuleSet, Topology, createBoard, createGameState, createMove, createPiece, getPieceAt, getPositionOf, movePieceOnBoard } from '@chess-kernel/core';

export const PIECE_TYPES = { KING: 'king', QUEEN: 'queen', ROOK: 'rook', BISHOP: 'bishop', KNIGHT: 'knight', PAWN: 'pawn' } as const;
export type FidePieceType = (typeof PIECE_TYPES)[keyof typeof PIECE_TYPES];
export type CastlingRight = 'K' | 'Q' | 'k' | 'q';
export interface FideStateMetadata { readonly castlingRights: ReadonlySet<CastlingRight>; readonly enPassantTarget?: Position; readonly halfmoveClock: number; readonly positionHistory: readonly string[]; }
export interface FideMoveMetadata { readonly kind: 'normal' | 'castle' | 'en-passant' | 'promotion'; readonly promotion?: Exclude<FidePieceType, 'king' | 'pawn'>; readonly capturedPieceId?: EntityId; }

const definitions: readonly PieceDefinition[] = [
  { type: PIECE_TYPES.KING, name: 'King', value: 0 }, { type: PIECE_TYPES.QUEEN, name: 'Queen', value: 9 },
  { type: PIECE_TYPES.ROOK, name: 'Rook', value: 5 }, { type: PIECE_TYPES.BISHOP, name: 'Bishop', value: 3 },
  { type: PIECE_TYPES.KNIGHT, name: 'Knight', value: 3 }, { type: PIECE_TYPES.PAWN, name: 'Pawn', value: 1 }
];
const order: readonly FidePieceType[] = [PIECE_TYPES.ROOK, PIECE_TYPES.KNIGHT, PIECE_TYPES.BISHOP, PIECE_TYPES.QUEEN, PIECE_TYPES.KING, PIECE_TYPES.BISHOP, PIECE_TYPES.KNIGHT, PIECE_TYPES.ROOK];
const pos = (file: number, rank: number): Position => ({ coords: [file, rank] });
const inside = (file: number, rank: number) => file >= 0 && file < 8 && rank >= 0 && rank < 8;

export class FideChessRuleSet implements RuleSet {
  readonly id = 'fide-chess'; readonly name = 'FIDE Chess'; readonly playerCount = 2; readonly requiredTopology = 'rect-8x8'; readonly pieceDefinitions = definitions;

  createInitialState(gameId: EntityId, players: readonly PlayerId[], topology: Topology): GameState {
    if (players.length !== 2 || players[0] === players[1]) throw new Error('FIDE chess requires two distinct players');
    if (topology.id !== this.requiredTopology || topology.dimensions !== 2) throw new Error('FIDE chess requires an 8x8 topology');
    const placed: { piece: Piece; position: Position }[] = [];
    const add = (id: string, type: FidePieceType, owner: PlayerId, file: number, rank: number) => placed.push({ piece: createPiece(id, type, owner), position: pos(file, rank) });
    for (let file = 0; file < 8; file++) { add(`p1-pawn-${file}`, PIECE_TYPES.PAWN, players[0], file, 1); add(`p2-pawn-${file}`, PIECE_TYPES.PAWN, players[1], file, 6); add(`p1-${order[file]}-${file}`, order[file], players[0], file, 0); add(`p2-${order[file]}-${file}`, order[file], players[1], file, 7); }
    return createGameState(gameId, createBoard(topology, placed), players, players[0], { castlingRights: new Set<CastlingRight>(['K', 'Q', 'k', 'q']), halfmoveClock: 0, positionHistory: [] });
  }

  generateMoves(state: GameState, player: PlayerId): readonly Move[] {
    if (state.currentPlayer !== player || !state.players.includes(player)) return [];
    const moves: Move[] = [];
    for (const [id, piece] of state.board.pieces) { if (piece.owner !== player) continue; const from = getPositionOf(state.board, id); if (!from) continue; for (const to of this.targets(state.board, piece, from)) { const captured = getPieceAt(state.board, to); moves.push(createMove(`${id}:${from.coords.join(',')}:${to.coords.join(',')}`, id, from, to, { kind: 'normal', capturedPieceId: captured?.id } satisfies FideMoveMetadata)); } }
    return Object.freeze(moves);
  }

  resolveMove(state: GameState, move: Move): MoveEffect | null {
    const piece = state.board.pieces.get(move.pieceId); if (!piece || !getPositionOf(state.board, move.pieceId)) return null;
    const mutation = movePieceOnBoard(state.board, move.pieceId, move.to); if (!mutation) return null;
    const metadata = state.metadata as FideStateMetadata | undefined; const captured = mutation.captured ? [mutation.captured] : [];
    return { board: mutation.board, captured, metadata: { castlingRights: metadata?.castlingRights ?? new Set<CastlingRight>(), halfmoveClock: piece.type === PIECE_TYPES.PAWN || captured.length > 0 ? 0 : (metadata?.halfmoveClock ?? 0) + 1, positionHistory: metadata?.positionHistory ?? [] }, resetsPlyCounter: piece.type === PIECE_TYPES.PAWN || captured.length > 0 };
  }

  checkGameOver(_state: GameState): GameResult | null { return null; }

  private targets(board: Board, piece: Piece, from: Position): Position[] {
    const [file, rank] = from.coords; if (piece.type === PIECE_TYPES.PAWN) return this.pawnTargets(board, piece, file, rank);
    const vectors: Record<string, readonly (readonly [number, number])[]> = { [PIECE_TYPES.KNIGHT]: [[1,2],[2,1],[2,-1],[1,-2],[-1,-2],[-2,-1],[-2,1],[-1,2]], [PIECE_TYPES.KING]: [[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]], [PIECE_TYPES.BISHOP]: [[1,1],[1,-1],[-1,1],[-1,-1]], [PIECE_TYPES.ROOK]: [[1,0],[-1,0],[0,1],[0,-1]], [PIECE_TYPES.QUEEN]: [[1,1],[1,-1],[-1,1],[-1,-1],[1,0],[-1,0],[0,1],[0,-1]] };
    const directions = vectors[piece.type] ?? []; const sliding = piece.type === PIECE_TYPES.BISHOP || piece.type === PIECE_TYPES.ROOK || piece.type === PIECE_TYPES.QUEEN; const result: Position[] = [];
    for (const [df, dr] of directions) for (let step = 1; step <= (sliding ? 7 : 1); step++) { const f = file + df * step, r = rank + dr * step; if (!inside(f, r)) break; const target = pos(f, r), occupant = getPieceAt(board, target); if (!occupant) result.push(target); else { if (occupant.owner !== piece.owner) result.push(target); break; } }
    return result;
  }

  private pawnTargets(board: Board, piece: Piece, file: number, rank: number): Position[] {
    const direction = rank <= 3 ? 1 : -1; const result: Position[] = [];
    if (inside(file, rank + direction) && !getPieceAt(board, pos(file, rank + direction))) { result.push(pos(file, rank + direction)); const start = direction === 1 ? 1 : 6; if (rank === start && !getPieceAt(board, pos(file, rank + direction * 2))) result.push(pos(file, rank + direction * 2)); }
    for (const df of [-1, 1]) { if (!inside(file + df, rank + direction)) continue; const target = getPieceAt(board, pos(file + df, rank + direction)); if (target && target.owner !== piece.owner) result.push(pos(file + df, rank + direction)); }
    return result;
  }
}

export const fideChess = new FideChessRuleSet();
