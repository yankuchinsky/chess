import { EntityId, PlayerId, Position } from '../core/types';
import { Piece } from '../core/piece';
import { Board } from '../space/board';

/**
 * Данные хода, смысл которых определяют правила.
 * Ядро их только хранит и возвращает в историю: рокировка, взятие на
 * проходе, превращение, выбор фигуры при сбросе — всё здесь.
 */
export type MoveMetadata = Readonly<Record<string, unknown>>;

/**
 * Данные состояния, смысл которых определяют правила.
 * Права на рокировку, цель для взятия на проходе, руки игроков в
 * Crazyhouse — ядро в это не заглядывает.
 */
export type StateMetadata = Readonly<Record<string, unknown>>;

/**
 * Ход: какая фигура, откуда и куда.
 *
 * Ядро не считает ход допустимым — это делает `RuleSet.generateMoves`.
 * `from`/`to` описывают геометрию перемещения; всё, что происходит
 * помимо неё, лежит в `metadata`.
 */
export interface Move {
  readonly id: EntityId;
  readonly pieceId: EntityId;
  readonly from: Position;
  readonly to: Position;
  readonly metadata?: MoveMetadata;
}

/** Создаёт неизменяемый ход. */
export function createMove(
  id: EntityId,
  pieceId: EntityId,
  from: Position,
  to: Position,
  metadata?: MoveMetadata
): Move {
  return Object.freeze({ id, pieceId, from, to, metadata });
}

/** Стадия партии. */
export type GamePhase = 'not-started' | 'in-progress' | 'finished';

/** Итог партии. */
export type GameResult =
  | { readonly winner: PlayerId; readonly reason: string }
  | { readonly draw: true; readonly reason: string };

/**
 * Состояние партии.
 *
 * Ничего игрового здесь нет: ни шахматных часов, ни правил ничьей.
 * `ply` — общий счётчик полуходов, который правила могут сбрасывать
 * через `MoveEffect.resetsPlyCounter`. Всё специфичное — в `metadata`.
 */
export interface GameState {
  readonly id: EntityId;
  readonly board: Board;
  readonly players: readonly PlayerId[];
  readonly currentPlayer: PlayerId;
  readonly phase: GamePhase;
  readonly result: GameResult | null;
  /** Счётчик полуходов с момента последнего сброса правилами. */
  readonly ply: number;
  readonly moveHistory: readonly Move[];
  /** Все фигуры, снятые с доски за партию, в порядке снятия. */
  readonly captured: readonly Piece[];
  readonly metadata?: StateMetadata;
}

/** Создаёт состояние партии до первого хода. */
export function createGameState(
  id: EntityId,
  board: Board,
  players: readonly PlayerId[],
  startingPlayer: PlayerId,
  metadata?: StateMetadata
): GameState {
  if (players.length === 0) {
    throw new Error('Game requires at least one player');
  }
  if (!players.includes(startingPlayer)) {
    throw new Error(`Starting player "${startingPlayer}" is not among the game players`);
  }

  return Object.freeze({
    id,
    board,
    players: Object.freeze([...players]),
    currentPlayer: startingPlayer,
    phase: 'not-started',
    result: null,
    ply: 0,
    moveHistory: Object.freeze([]),
    captured: Object.freeze([]),
    metadata
  });
}

/** Возвращает следующего игрока по кругу. */
export function nextPlayer(state: GameState): PlayerId {
  const index = state.players.indexOf(state.currentPlayer);
  const nextIndex = (index + 1) % state.players.length;
  return state.players[nextIndex];
}
