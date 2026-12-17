import { createBoard, createGameState, createMove, createPiece, createPosition, getPositionOf } from '@chess-kernel/core';
import type { Board, EntityId, GameState, Move, Piece, PlayerId } from '@chess-kernel/core';
import type { CastlingRight, FideStateMetadata } from './index';

export interface SerializedFideState {
  readonly version: 1;
  readonly id: EntityId;
  readonly players: readonly PlayerId[];
  readonly currentPlayer: PlayerId;
  readonly phase: GameState['phase'];
  readonly result: GameState['result'];
  readonly ply: number;
  readonly board: readonly { readonly id: EntityId; readonly type: string; readonly owner: PlayerId; readonly position: readonly number[] }[];
  readonly moveHistory: readonly Move[];
  readonly captured: readonly Piece[];
  readonly metadata?: {
    readonly castlingRights: readonly string[];
    readonly enPassantTarget?: readonly number[];
    readonly halfmoveClock: number;
    readonly fullmoveNumber: number;
    readonly positionHistory: readonly string[];
  };
}

export function serializeFideState(state: GameState): string {
  const metadata = state.metadata as FideStateMetadata | undefined;
  const board = [...state.board.pieces.values()]
    .map((piece) => ({ id: piece.id, type: piece.type, owner: piece.owner, position: [...(getPositionOf(state.board, piece.id)?.coords ?? [])] }))
    .sort((a, b) => a.id.localeCompare(b.id));
  const payload: SerializedFideState = {
    version: 1,
    id: state.id,
    players: [...state.players],
    currentPlayer: state.currentPlayer,
    phase: state.phase,
    result: state.result,
    ply: state.ply,
    board,
    moveHistory: state.moveHistory.map((move) => ({ ...move, from: { coords: [...move.from.coords] }, to: { coords: [...move.to.coords] } })),
    captured: state.captured.map((piece) => ({ ...piece })),
    metadata: metadata ? {
      castlingRights: [...metadata.castlingRights].sort(),
      enPassantTarget: metadata.enPassantTarget ? [...metadata.enPassantTarget.coords] : undefined,
      halfmoveClock: metadata.halfmoveClock,
      fullmoveNumber: metadata.fullmoveNumber,
      positionHistory: [...metadata.positionHistory]
    } : undefined
  };
  return JSON.stringify(payload);
}

export function deserializeFideState(serialized: string, topology: Board['topology']): GameState {
  const payload = JSON.parse(serialized) as SerializedFideState;
  if (payload.version !== 1) throw new Error(`Unsupported FIDE state version: ${payload.version}`);
  const placed = payload.board.map((item) => ({ piece: createPiece(item.id, item.type, item.owner), position: createPosition(...item.position) }));
  const metadata = payload.metadata ? {
    castlingRights: new Set<CastlingRight>(payload.metadata.castlingRights as CastlingRight[]),
    enPassantTarget: payload.metadata.enPassantTarget ? createPosition(...payload.metadata.enPassantTarget) : undefined,
    halfmoveClock: payload.metadata.halfmoveClock,
    fullmoveNumber: payload.metadata.fullmoveNumber,
    positionHistory: [...payload.metadata.positionHistory]
  } : undefined;
  const base = createGameState(payload.id, createBoard(topology, placed), payload.players, payload.currentPlayer, metadata);
  return Object.freeze({
    ...base,
    phase: payload.phase,
    result: payload.result,
    ply: payload.ply,
    moveHistory: Object.freeze(payload.moveHistory.map((move) => createMove(move.id, move.pieceId, createPosition(...move.from.coords), createPosition(...move.to.coords), move.metadata))),
    captured: Object.freeze(payload.captured.map((piece) => createPiece(piece.id, piece.type, piece.owner)))
  });
}
