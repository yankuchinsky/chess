import { describe, expect, it } from 'vitest';
import {
  RectangularTopology,
  createBoard,
  createGameState,
  createMove,
  createPiece,
  createPosition,
  getPieceAt,
  getPositionOf,
  movePieceOnBoard,
  playMove,
  validateBoard,
  type GameState,
  type Move,
  type RuleSet
} from '../src/index';

/**
 * Ядро не должно знать о шахматах. Проверяем это буквально:
 * описываем игру, в которой нет ни короля, ни шаха, ни пешек.
 *
 * Правила «толкалки»: у каждого игрока одна фигура, за ход она
 * сдвигается на одну клетку в любом из восьми направлений.
 * Фигура соперника выталкивается с доски. Побеждает тот,
 * кто вытолкнул чужую фигуру.
 */
const pushRuleset: RuleSet = {
  id: 'push',
  name: 'Push-out',

  createInitialState(gameId, players, topology) {
    const board = createBoard(topology, [
      { piece: createPiece('a1', 'runner', players[0]), position: createPosition(0, 0) },
      { piece: createPiece('b1', 'runner', players[1]), position: createPosition(1, 1) }
    ]);
    return createGameState(gameId, board, players, players[0]);
  },

  generateMoves(state, player) {
    const moves: Move[] = [];
    for (const [id, piece] of state.board.pieces) {
      if (piece.owner !== player) continue;

      const from = getPositionOf(state.board, id);
      if (!from) continue;

      for (const to of state.board.topology.getNeighbors(from)) {
        const occupant = getPieceAt(state.board, to);
        if (occupant && occupant.owner === player) continue;

        moves.push(createMove(`${id}-${to.coords.join(':')}`, id, from, to));
      }
    }
    return moves;
  },

  resolveMove(state, move) {
    const mutation = movePieceOnBoard(state.board, move.pieceId, move.to);
    if (!mutation) return null;

    return {
      board: mutation.board,
      captured: mutation.captured ? [mutation.captured] : []
    };
  },

  checkGameOver(state) {
    // Побеждает игрок, у которого осталась фигура на доске.
    const alive = state.players.filter((player) =>
      [...state.board.pieces.values()].some((piece) => piece.owner === player)
    );
    if (alive.length === 1) {
      return { winner: alive[0], reason: 'opponent pushed out' };
    }
    return null;
  }
};

describe('ядро не зависит от шахмат', () => {
  it('описывает и проводит партию в игре без королей и шаха', () => {
    const topology = new RectangularTopology(3, 3);
    let state = pushRuleset.createInitialState('game-1', ['north', 'south'], topology);

    expect(state.phase).toBe('not-started');
    expect(state.currentPlayer).toBe('north');

    // north толкает south с доски.
    const push = pushRuleset
      .generateMoves(state, 'north')
      .find((move) => move.to.coords[0] === 1 && move.to.coords[1] === 1);

    expect(push).toBeDefined();

    const outcome = playMove(pushRuleset, state, push!);
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;

    state = outcome.state;
    expect(state.phase).toBe('finished');
    expect(state.result).toEqual({ winner: 'north', reason: 'opponent pushed out' });
    expect(state.captured).toHaveLength(1);
    expect(state.captured[0].id).toBe('b1');
  });

  it('отклоняет ход, которого нет в списке допустимых', () => {
    const topology = new RectangularTopology(3, 3);
    const state = pushRuleset.createInitialState('game-2', ['north', 'south'], topology);

    // Фигура south не может ходить, когда очередь north.
    const forged = createMove('forged', 'b1', createPosition(1, 1), createPosition(0, 0));
    const outcome = playMove(pushRuleset, state, forged);

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.reason).toBe('illegal-move');
  });

  it('после конца партии ходы не принимаются', () => {
    const topology = new RectangularTopology(3, 3);
    const initial = pushRuleset.createInitialState('game-3', ['north', 'south'], topology);

    const push = pushRuleset
      .generateMoves(initial, 'north')
      .find((move) => move.to.coords[0] === 1 && move.to.coords[1] === 1)!;

    const first = playMove(pushRuleset, initial, push);
    expect(first.ok).toBe(true);
    if (!first.ok) return;

    const again = createMove('again', 'a1', createPosition(1, 1), createPosition(0, 0));
    const outcome = playMove(pushRuleset, first.state, again);

    expect(outcome.ok).toBe(false);
    if (outcome.ok) return;
    expect(outcome.reason).toBe('game-finished');
  });
});

describe('доска — единственный владелец размещения', () => {
  it('фигура не знает своей позиции, доска знает', () => {
    const topology = new RectangularTopology(8, 8);
    const piece = createPiece('w-king', 'king', 'white');
    const board = createBoard(topology, [{ piece, position: createPosition(4, 0) }]);

    expect('position' in piece).toBe(false);
    const state = createGameState('g', board, ['white'], 'white');
    expect(getPositionOf(state.board, 'w-king')).toEqual(createPosition(4, 0));
  });

  it('снятая фигура исчезает из обеих карт', () => {
    const topology = new RectangularTopology(8, 8);
    const board = createBoard(topology, [
      { piece: createPiece('a', 'rook', 'white'), position: createPosition(0, 0) },
      { piece: createPiece('b', 'pawn', 'black'), position: createPosition(0, 7) }
    ]);

    const mutation = movePieceOnBoard(board, 'a', createPosition(0, 7));
    expect(mutation).not.toBeNull();
    expect(mutation!.captured?.id).toBe('b');
    expect(mutation!.board.pieces.has('b')).toBe(false);
    expect(validateBoard(mutation!.board)).toEqual([]);
  });

  it('нельзя поставить фигуру вне топологии', () => {
    const topology = new RectangularTopology(8, 8);
    expect(() =>
      createBoard(topology, [
        { piece: createPiece('x', 'pawn', 'white'), position: createPosition(99, 99) }
      ])
    ).toThrow(/not part of topology/);
  });
});
