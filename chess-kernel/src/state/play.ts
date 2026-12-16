import { GameResult, GameState, Move, nextPlayer } from './game-state';
import { MoveEffect, RuleSet, sameMove } from '../core/ruleset';

/**
 * Результат попытки сделать ход.
 *
 * Возвращается вместо исключения: недопустимый ход — обычная ситуация
 * (пользователь промахнулся, сеть прислала мусор), а не авария.
 */
export type MoveOutcome =
  | { readonly ok: true; readonly state: GameState }
  | { readonly ok: false; readonly reason: MoveRejection };

/** Почему ход не принят. */
export type MoveRejection =
  /** В такой позиции такого хода нет в списке допустимых. */
  | 'illegal-move'
  /** Партия уже закончена. */
  | 'game-finished'
  /** Правила не смогли разрешить ход (например, фигуры нет на доске). */
  | 'unresolvable-move';

/**
 * Применяет ход к состоянию.
 *
 * Ядро выполняет только общую часть: проверяет, что партия идёт,
 * что ход есть среди допустимых, применяет эффект правил, переписывает
 * историю и передаёт ход следующему игроку. Решение «какой ход возможен»
 * и «что он меняет» целиком принадлежит правилам.
 */
export function playMove(
  ruleset: RuleSet,
  state: GameState,
  move: Move
): MoveOutcome {
  if (state.phase === 'finished') {
    return { ok: false, reason: 'game-finished' };
  }

  const available = ruleset.generateMoves(state, state.currentPlayer);
  if (!available.some((candidate) => sameMove(candidate, move))) {
    return { ok: false, reason: 'illegal-move' };
  }

  const effect = ruleset.resolveMove(state, move);
  if (!effect) {
    return { ok: false, reason: 'unresolvable-move' };
  }

  const nextState = applyEffect(state, move, effect);

  // Итог проверяется после хода: правила смотрят на новое состояние.
  const result = ruleset.checkGameOver(nextState);
  return {
    ok: true,
    state: result ? finishGame(nextState, result) : nextState
  };
}

/** Применяет готовый эффект хода, не проверяя легальность. */
export function applyEffect(
  state: GameState,
  move: Move,
  effect: MoveEffect
): GameState {
  const captured = effect.captured ?? [];
  const ply = effect.resetsPlyCounter ? 0 : state.ply + 1;

  return Object.freeze({
    ...state,
    board: effect.board,
    currentPlayer: nextPlayer(state),
    phase: 'in-progress',
    ply,
    moveHistory: Object.freeze([...state.moveHistory, move]),
    captured: captured.length
      ? Object.freeze([...state.captured, ...captured])
      : state.captured,
    metadata: effect.metadata ?? state.metadata
  });
}

/** Завершает партию с указанным итогом. */
export function finishGame(state: GameState, result: GameResult): GameState {
  return Object.freeze({ ...state, phase: 'finished', result });
}

/** Все ходы текущего игрока. Удобная обёртка над правилами. */
export function legalMoves(ruleset: RuleSet, state: GameState): readonly Move[] {
  if (state.phase === 'finished') return Object.freeze([]);
  return ruleset.generateMoves(state, state.currentPlayer);
}
