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
  nextPlayer,
  movePieceOnBoard,
  placePieceOnBoard,
  removePieceFromBoard,
  transformPiece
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
  readonly [key: string]: unknown;
  readonly castlingRights: ReadonlySet<CastlingRight>;
  readonly enPassantTarget?: Position;
  readonly halfmoveClock: number;
  readonly fullmoveNumber: number;
  readonly positionHistory: readonly string[];
}

export interface FideMoveMetadata {
  readonly [key: string]: unknown;
  readonly kind: 'normal' | 'castle' | 'en-passant' | 'promotion';
  readonly side?: 'king' | 'queen';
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

    const state = createGameState(gameId, createBoard(topology, placed), players, players[0], {
      castlingRights: new Set<CastlingRight>(['K', 'Q', 'k', 'q']),
      halfmoveClock: 0,
      fullmoveNumber: 1,
      positionHistory: []
    });
    return Object.freeze({ ...state, metadata: { ...state.metadata, positionHistory: [this.positionKey(state)] } });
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
        const reachesPromotionRank = piece.type === PIECE_TYPES.PAWN && (to.coords[1] === 0 || to.coords[1] === 7);
        const enPassantCapture = this.enPassantCapture(state, piece, to);
        const promotionTypes: readonly (FidePieceType | undefined)[] = reachesPromotionRank
          ? [PIECE_TYPES.QUEEN, PIECE_TYPES.ROOK, PIECE_TYPES.BISHOP, PIECE_TYPES.KNIGHT]
          : [undefined];
        for (const promotion of promotionTypes) {
          const metadata: FideMoveMetadata = reachesPromotionRank
            ? { kind: 'promotion', promotion: promotion as Exclude<FidePieceType, 'king' | 'pawn'>, capturedPieceId: captured?.id }
            : enPassantCapture
              ? { kind: 'en-passant', capturedPieceId: enPassantCapture.id }
            : { kind: 'normal', capturedPieceId: captured?.id };
          const suffix = reachesPromotionRank ? `:${promotion}` : enPassantCapture ? ':en-passant' : '';
          moves.push(createMove(`${this.moveId(pieceId, from, to)}${suffix}`, pieceId, from, to, metadata));
        }
      }
      if (piece.type === PIECE_TYPES.KING) {
        moves.push(...this.castlingMoves(state, piece, from));
      }
    }
    return Object.freeze(moves.filter((move) => !this.leavesKingInCheck(state, move, player)));
  }

  resolveMove(state: GameState, move: Move): MoveEffect | null {
    const piece = state.board.pieces.get(move.pieceId);
    if (!piece || !getPositionOf(state.board, move.pieceId)) return null;

    const moveMetadata = move.metadata as FideMoveMetadata | undefined;
    const castle = moveMetadata?.kind === 'castle' ? this.castleSpec(state, piece, move.to) : undefined;
    if (moveMetadata?.kind === 'castle' && !castle) return null;
    const expectedEnPassant = this.enPassantCapture(state, piece, move.to);
    if (expectedEnPassant && (moveMetadata?.kind !== 'en-passant' || moveMetadata.capturedPieceId !== expectedEnPassant.id)) return null;
    if (moveMetadata?.kind === 'en-passant' && !expectedEnPassant) return null;

    const mutation = movePieceOnBoard(state.board, move.pieceId, move.to);
    if (!mutation) return null;

    let resultBoard = mutation.board;
    let captured = mutation.captured ? [mutation.captured] : [];

    if (moveMetadata?.kind === 'en-passant') {
      const expected = expectedEnPassant;
      if (!expected || expected.id !== moveMetadata.capturedPieceId) return null;
      const removed = removePieceFromBoard(resultBoard, expected.id);
      if (!removed) return null;
      resultBoard = removed.board;
      captured = [expected];
    }

    if (castle) {
      const rookMutation = movePieceOnBoard(resultBoard, castle.rookId, castle.rookTo);
      if (!rookMutation) return null;
      resultBoard = rookMutation.board;
    }

    if (piece.type === PIECE_TYPES.PAWN && (move.to.coords[1] === 0 || move.to.coords[1] === 7)) {
      const promotion = moveMetadata?.kind === 'promotion' ? moveMetadata.promotion : undefined;
      if (!promotion) return null;
      const removed = removePieceFromBoard(resultBoard, piece.id);
      if (!removed) return null;
      const promoted = placePieceOnBoard(removed.board, transformPiece(piece, promotion), move.to);
      if (!promoted) return null;
      resultBoard = promoted;
    }

    const previous = state.metadata as FideStateMetadata | undefined;
    const pawnDoubleStep = piece.type === PIECE_TYPES.PAWN && Math.abs(move.to.coords[1] - move.from.coords[1]) === 2;
    const nextMetadata: FideStateMetadata = {
      castlingRights: this.updatedCastlingRights(state, piece, move, captured[0]),
      enPassantTarget: pawnDoubleStep ? pos(move.from.coords[0], (move.from.coords[1] + move.to.coords[1]) / 2) : undefined,
      halfmoveClock: piece.type === PIECE_TYPES.PAWN || captured.length > 0 ? 0 : (previous?.halfmoveClock ?? 0) + 1,
      fullmoveNumber: (previous?.fullmoveNumber ?? 1) + (state.currentPlayer === state.players[1] ? 1 : 0),
      positionHistory: previous?.positionHistory ?? []
    };
    const preview: GameState = Object.freeze({
      ...state,
      board: resultBoard,
      currentPlayer: nextPlayer(state) as PlayerId,
      metadata: nextMetadata
    });
    return {
      board: resultBoard,
      captured,
      metadata: { ...nextMetadata, positionHistory: [...nextMetadata.positionHistory, this.positionKey(preview)] },
      resetsPlyCounter: piece.type === PIECE_TYPES.PAWN || captured.length > 0
    };
  }

  checkGameOver(state: GameState): GameResult | null {
    if (this.isInsufficientMaterial(state)) return { draw: true, reason: 'insufficient-material' };
    if (this.generateMoves(state, state.currentPlayer).length > 0) return null;
    if (!this.isInCheck(state, state.currentPlayer)) return { draw: true, reason: 'stalemate' };
    const winner = state.players.find((player) => player !== state.currentPlayer);
    return winner ? { winner, reason: 'checkmate' } : null;
  }

  /** Implements the standard automatic dead-material cases. */
  isInsufficientMaterial(state: GameState): boolean {
    const pieces = [...state.board.pieces.values()].filter((piece) => piece.type !== PIECE_TYPES.KING);
    if (pieces.some((piece) => ([PIECE_TYPES.PAWN, PIECE_TYPES.ROOK, PIECE_TYPES.QUEEN] as readonly FidePieceType[]).includes(piece.type as FidePieceType))) return false;
    if (pieces.length === 0) return true;
    if (pieces.length === 1) return pieces[0].type === PIECE_TYPES.BISHOP || pieces[0].type === PIECE_TYPES.KNIGHT;
    if (pieces.length !== 2 || pieces.some((piece) => piece.type !== PIECE_TYPES.BISHOP)) return false;

    const colors = pieces.map((piece) => {
      const position = getPositionOf(state.board, piece.id);
      return position ? (position.coords[0] + position.coords[1]) % 2 : -1;
    });
    return colors[0] === colors[1] && colors[0] !== -1;
  }

  toFen(state: GameState): string {
    const ranks: string[] = [];
    for (let rank = 7; rank >= 0; rank--) {
      let row = '';
      let empty = 0;
      for (let file = 0; file < 8; file++) {
        const piece = getPieceAt(state.board, pos(file, rank));
        if (!piece) { empty++; continue; }
        if (empty) { row += empty; empty = 0; }
        const letter = this.fenLetter(piece.type);
        row += piece.owner === state.players[0] ? letter.toUpperCase() : letter;
      }
      if (empty) row += empty;
      ranks.push(row);
    }
    const metadata = state.metadata as FideStateMetadata | undefined;
    const rights = [...(metadata?.castlingRights ?? [])].sort().join('') || '-';
    const enPassant = metadata?.enPassantTarget ? this.algebraic(metadata.enPassantTarget) : '-';
    const active = state.currentPlayer === state.players[0] ? 'w' : 'b';
    return `${ranks.join('/')} ${active} ${rights} ${enPassant} ${metadata?.halfmoveClock ?? 0} ${metadata?.fullmoveNumber ?? 1}`;
  }

  fromFen(fen: string, gameId: EntityId, players: readonly [PlayerId, PlayerId], topology: Topology): GameState {
    if (topology.id !== this.requiredTopology) throw new Error('FIDE FEN requires an 8x8 topology');
    const fields = fen.trim().split(/\s+/);
    if (fields.length !== 6) throw new Error('FEN must contain six fields');
    const [placement, active, castling, enPassant, halfmove, fullmove] = fields;
    if (active !== 'w' && active !== 'b') throw new Error('FEN active color must be w or b');
    const placed: { piece: Piece; position: Position }[] = [];
    let pieceNumber = 0;
    const ranks = placement.split('/');
    if (ranks.length !== 8) throw new Error('FEN placement must contain eight ranks');
    for (let row = 0; row < 8; row++) {
      let file = 0;
      for (const token of ranks[row]) {
        if (/^[1-8]$/.test(token)) file += Number(token);
        else {
          const lower = token.toLowerCase();
          const type = this.pieceTypeFromFen(lower);
          if (!type || file >= 8) throw new Error(`Invalid FEN piece: ${token}`);
          const owner = token === token.toUpperCase() ? players[0] : players[1];
          placed.push({ piece: createPiece(`fen-${pieceNumber++}`, type, owner), position: pos(file, 7 - row) });
          file++;
        }
      }
      if (file !== 8) throw new Error('FEN rank does not contain eight squares');
    }
    const enPassantTarget = enPassant === '-' ? undefined : this.positionFromAlgebraic(enPassant);
    const state = createGameState(gameId, createBoard(topology, placed), players, active === 'w' ? players[0] : players[1], {
      castlingRights: castling === '-' ? new Set<CastlingRight>() : new Set([...castling].filter((right): right is CastlingRight => 'KQkq'.includes(right))),
      enPassantTarget,
      halfmoveClock: this.parseNonNegativeInt(halfmove, 'halfmove clock'),
      fullmoveNumber: Math.max(1, this.parseNonNegativeInt(fullmove, 'fullmove number')),
      positionHistory: []
    });
    return Object.freeze({ ...state, metadata: { ...state.metadata, positionHistory: [this.positionKey(state)] } });
  }

  /** Stable position identity for repetition detection. Piece ids are deliberately excluded. */
  positionKey(state: GameState): string {
    const pieces = [...state.board.cells.entries()]
      .filter(([, cell]) => Boolean(cell.piece))
      .map(([square, cell]): readonly [string, number, string] => {
        const piece = cell.piece!;
        return [square, state.players.indexOf(piece.owner), piece.type];
      })
      .sort(([a], [b]) => a.localeCompare(b));
    const metadata = state.metadata as FideStateMetadata | undefined;
    const enPassant = metadata?.enPassantTarget?.coords ?? null;
    const castlingRights = [...(metadata?.castlingRights ?? [])].sort();
    return JSON.stringify({
      pieces,
      currentPlayer: state.players.indexOf(state.currentPlayer),
      castlingRights,
      enPassant
    });
  }

  /** Threefold repetition is claimable, so it is exposed without ending the game automatically. */
  isThreefoldRepetition(state: GameState): boolean {
    const key = this.positionKey(state);
    const history = [...((state.metadata as FideStateMetadata | undefined)?.positionHistory ?? [])];
    if (history[history.length - 1] !== key) history.push(key);
    return history.filter((entry) => entry === key).length >= 3;
  }

  /** Fivefold repetition is detected here; an outer policy decides how to finish the game. */
  isFivefoldRepetition(state: GameState): boolean {
    const key = this.positionKey(state);
    const history = [...((state.metadata as FideStateMetadata | undefined)?.positionHistory ?? [])];
    if (history[history.length - 1] !== key) history.push(key);
    return history.filter((entry) => entry === key).length >= 5;
  }

  /** The 50-move rule is claimable after 100 halfmoves. */
  isFiftyMoveClaimable(state: GameState): boolean {
    return this.halfmoveClock(state) >= 100;
  }

  /** The 75-move rule reaches its automatic-draw threshold after 150 halfmoves. */
  isSeventyFiveMoveAutomatic(state: GameState): boolean {
    return this.halfmoveClock(state) >= 150;
  }

  private halfmoveClock(state: GameState): number {
    return (state.metadata as FideStateMetadata | undefined)?.halfmoveClock ?? 0;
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

    const enPassantTarget = (state.metadata as FideStateMetadata | undefined)?.enPassantTarget;
    if (enPassantTarget && enPassantTarget.coords[1] === oneStep && Math.abs(enPassantTarget.coords[0] - file) === 1 && !getPieceAt(state.board, enPassantTarget)) {
      const captured = getPieceAt(state.board, pos(enPassantTarget.coords[0], rank));
      if (captured && captured.owner !== piece.owner && captured.type === PIECE_TYPES.PAWN) targets.push(enPassantTarget);
    }
    return targets;
  }

  private castlingMoves(state: GameState, king: Piece, from: Position): Move[] {
    const result: Move[] = [];
    for (const side of ['king', 'queen'] as const) {
      const spec = this.castleSpec(state, king, side === 'king' ? pos(6, king.owner === state.players[0] ? 0 : 7) : pos(2, king.owner === state.players[0] ? 0 : 7));
      if (!spec) continue;
      result.push(createMove(`${this.moveId(king.id, from, spec.kingTo)}:castle-${side}`, king.id, from, spec.kingTo, { kind: 'castle', side }));
    }
    return result;
  }

  private castleSpec(state: GameState, king: Piece, target: Position): { rookId: EntityId; rookTo: Position; kingTo: Position } | undefined {
    if (king.type !== PIECE_TYPES.KING) return undefined;
    const bottom = king.owner === state.players[0];
    const rank = bottom ? 0 : 7;
    const from = getPositionOf(state.board, king.id);
    if (!from || from.coords[0] !== 4 || from.coords[1] !== rank) return undefined;
    const targetFile = target.coords[0];
    const side = targetFile === 6 ? 'king' : targetFile === 2 ? 'queen' : undefined;
    if (!side || target.coords[1] !== rank) return undefined;
    const right: CastlingRight = bottom ? (side === 'king' ? 'K' : 'Q') : (side === 'king' ? 'k' : 'q');
    const rights = (state.metadata as FideStateMetadata | undefined)?.castlingRights;
    if (!rights?.has(right) || this.isInCheck(state, king.owner)) return undefined;
    const rookFile = side === 'king' ? 7 : 0;
    const rook = getPieceAt(state.board, pos(rookFile, rank));
    if (!rook || rook.owner !== king.owner || rook.type !== PIECE_TYPES.ROOK) return undefined;
    const between = side === 'king' ? [5, 6] : [1, 2, 3];
    if (between.some((file) => getPieceAt(state.board, pos(file, rank)))) return undefined;
    const transit = side === 'king' ? pos(5, rank) : pos(3, rank);
    const kingTarget = side === 'king' ? pos(6, rank) : pos(2, rank);
    if (this.isSquareAttacked(state, transit, state.players[1 - state.players.indexOf(king.owner)]) || this.isSquareAttacked(state, kingTarget, state.players[1 - state.players.indexOf(king.owner)])) return undefined;
    return { rookId: rook.id, rookTo: side === 'king' ? pos(5, rank) : pos(3, rank), kingTo: kingTarget };
  }

  private updatedCastlingRights(state: GameState, piece: Piece, move: Move, captured?: Piece): ReadonlySet<CastlingRight> {
    const previous = state.metadata as FideStateMetadata | undefined;
    const rights = new Set<CastlingRight>(previous?.castlingRights ?? []);
    const bottom = piece.owner === state.players[0];
    if (piece.type === PIECE_TYPES.KING) {
      rights.delete(bottom ? 'K' : 'k');
      rights.delete(bottom ? 'Q' : 'q');
    }
    if (piece.type === PIECE_TYPES.ROOK || captured?.type === PIECE_TYPES.ROOK) {
      for (const [right, file, rank, owner] of [
        ['Q', 0, 0, state.players[0]], ['K', 7, 0, state.players[0]],
        ['q', 0, 7, state.players[1]], ['k', 7, 7, state.players[1]]
      ] as const) {
        if ((piece.type === PIECE_TYPES.ROOK && piece.owner === owner && move.from.coords[0] === file && move.from.coords[1] === rank) ||
            (captured?.owner === owner && getPositionOf(state.board, captured.id)?.coords[0] === file && getPositionOf(state.board, captured.id)?.coords[1] === rank)) rights.delete(right);
      }
    }
    return rights;
  }

  private enPassantCapture(state: GameState, piece: Piece, target: Position): Piece | undefined {
    if (piece.type !== PIECE_TYPES.PAWN) return undefined;
    const metadata = state.metadata as FideStateMetadata | undefined;
    const enPassantTarget = metadata?.enPassantTarget;
    if (!enPassantTarget || enPassantTarget.coords[0] !== target.coords[0] || enPassantTarget.coords[1] !== target.coords[1]) return undefined;
    const from = getPositionOf(state.board, piece.id);
    if (!from || Math.abs(target.coords[0] - from.coords[0]) !== 1 || getPieceAt(state.board, target)) return undefined;
    const captured = getPieceAt(state.board, pos(target.coords[0], from.coords[1]));
    return captured?.owner !== piece.owner && captured?.type === PIECE_TYPES.PAWN ? captured : undefined;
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

  private fenLetter(type: string): string {
    const letters: Record<string, string> = { king: 'k', queen: 'q', rook: 'r', bishop: 'b', knight: 'n', pawn: 'p' };
    const letter = letters[type];
    if (!letter) throw new Error(`Cannot encode unknown piece type: ${type}`);
    return letter;
  }

  private pieceTypeFromFen(letter: string): FidePieceType | undefined {
    const types: Record<string, FidePieceType> = { k: PIECE_TYPES.KING, q: PIECE_TYPES.QUEEN, r: PIECE_TYPES.ROOK, b: PIECE_TYPES.BISHOP, n: PIECE_TYPES.KNIGHT, p: PIECE_TYPES.PAWN };
    return types[letter];
  }

  private algebraic(position: Position): string {
    const [file, rank] = position.coords;
    if (!inside(file, rank)) throw new Error('Position is outside the chess board');
    return `${String.fromCharCode(97 + file)}${rank + 1}`;
  }

  private positionFromAlgebraic(value: string): Position {
    if (!/^[a-h][1-8]$/.test(value)) throw new Error(`Invalid en passant square: ${value}`);
    return pos(value.charCodeAt(0) - 97, Number(value[1]) - 1);
  }

  private parseNonNegativeInt(value: string, field: string): number {
    if (!/^\d+$/.test(value)) throw new Error(`Invalid FEN ${field}: ${value}`);
    return Number(value);
  }

  private moveId(pieceId: EntityId, from: Position, to: Position): string {
    return `${pieceId}:${from.coords.join(',')}:${to.coords.join(',')}`;
  }
}

export const fideChess = new FideChessRuleSet();

export { FideGame } from './game';
export type { FideGameOptions } from './game';
export { deserializeFideState, serializeFideState } from './serialization';
export type { SerializedFideState } from './serialization';
export { createFideGame, fidePlugin } from './plugin';
export type { FidePluginDescriptor } from './plugin';
