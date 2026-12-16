import { describe, it, expect } from 'vitest';
import { createPiece, transformPiece } from '../src/index';
import type { Piece } from '../src/index';

describe('Piece', () => {
  it('carries id, type and owner', () => {
    const piece = createPiece('p1', 'pawn', 'white');
    expect(piece.id).toBe('p1');
    expect(piece.type).toBe('pawn');
    expect(piece.owner).toBe('white');
  });

  it('knows nothing about position', () => {
    const piece = createPiece('p1', 'pawn', 'white');
    expect(Object.keys(piece).sort()).toEqual(['id', 'owner', 'type']);
    expect('position' in piece).toBe(false);
  });

  it('is immutable', () => {
    const piece = createPiece('p1', 'pawn', 'white');
    expect(Object.isFrozen(piece)).toBe(true);
  });

  it('transformPiece changes type only', () => {
    const pawn = createPiece('p1', 'pawn', 'white');
    const queen: Piece = transformPiece(pawn, 'queen');
    expect(queen.type).toBe('queen');
    expect(queen.id).toBe(pawn.id);
    expect(queen.owner).toBe(pawn.owner);
    expect(pawn.type).toBe('pawn');
  });

  it('does not let unrelated owners confuse identity', () => {
    const white = createPiece('p1', 'pawn', 'white');
    const black = createPiece('p1', 'pawn', 'black');
    expect(white).not.toEqual(black);
  });
});
