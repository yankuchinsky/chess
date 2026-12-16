import { EntityId, PieceType, PlayerId } from './types';

/**
 * Abstract piece — pure data only.
 * The kernel knows nothing about where a piece is, what it does, or who
 * it belongs to beyond the owner label. Position, movement and rules are
 * owned by higher layers.
 */
export interface Piece {
  readonly id: EntityId;
  readonly type: PieceType;
  readonly owner: PlayerId;
}

/**
 * Creates a new piece instance
 */
export function createPiece(
  id: EntityId,
  type: PieceType,
  owner: PlayerId
): Piece {
  return Object.freeze({
    id,
    type,
    owner
  });
}

/**
 * Returns a new piece with updated type (for promotions, transformations)
 */
export function transformPiece(piece: Piece, newType: PieceType): Piece {
  return createPiece(piece.id, newType, piece.owner);
}
