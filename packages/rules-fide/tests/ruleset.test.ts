import { RectangularTopology, getOccupiedPositions, validateBoard } from '@chess-kernel/core';
import { FideChessRuleSet, PIECE_TYPES } from '../src/index';

describe('FideChessRuleSet stage 0', () => {
  const rules = new FideChessRuleSet();
  const topology = new RectangularTopology(8, 8);

  it('creates a valid initial state with 32 pieces', () => {
    const state = rules.createInitialState('smoke-game', ['player-a', 'player-b'], topology);

    expect(state.phase).toBe('not-started');
    expect(state.currentPlayer).toBe('player-a');
    expect(state.board.pieces.size).toBe(32);
    expect(getOccupiedPositions(state.board)).toHaveLength(32);
    expect(validateBoard(state.board)).toEqual([]);
  });

  it('uses the supplied player ids for both sides', () => {
    const state = rules.createInitialState('custom-players', ['alice', 'bob'], topology);
    const owners = new Set([...state.board.pieces.values()].map((piece) => piece.owner));

    expect(owners).toEqual(new Set(['alice', 'bob']));
    expect([...state.board.pieces.values()].filter((piece) => piece.type === PIECE_TYPES.KING)).toHaveLength(2);
  });

  it('rejects invalid player and topology configuration', () => {
    expect(() => rules.createInitialState('bad-players', ['only-one'], topology)).toThrow();
    expect(() => rules.createInitialState('bad-topology', ['a', 'b'], new RectangularTopology(10, 8))).toThrow();
  });
});
