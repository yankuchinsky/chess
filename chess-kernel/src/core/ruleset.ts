import { EntityId, PlayerId } from './types';
import { Piece } from './piece';
import { Board } from '../space/board';
import { Topology } from '../space/topology';
import { GameResult, GameState, Move, StateMetadata } from '../state/game-state';

/**
 * Что ход делает с миром игры.
 *
 * Правила возвращают готовую доску: превращение, рокировка, взятие на
 * проходе — всё это меняет доску не так, как «фигура переехала в целевую
 * клетку». Ядро такие тонкости не разбирает.
 */
export interface MoveEffect {
  /** Доска после хода. */
  readonly board: Board;
  /**
   * Снятые фигуры. Может не совпадать с фигурой на целевой клетке
   * (взятие на проходе бьёт не туда, куда идёт фигура).
   */
  readonly captured?: readonly Piece[];
  /** Новые метаданные состояния, если правила их меняют. */
  readonly metadata?: StateMetadata;
  /** Сбрасывать ли общий счётчик полуходов (например, ход пешкой). */
  readonly resetsPlyCounter?: boolean;
}

/**
 * Контракт игры. Ядро не знает ни одной конкретной игры: всё, что
 * относится к шахматам, шашкам или вашей собственной игре, живёт здесь.
 *
 * Единственный источник истины о возможных ходах — `generateMoves`.
 * Легальность хода определяется членством в этом списке, поэтому
 * проверка и исполнение не могут разойтись.
 */
export interface RuleSet {
  /** Уникальный идентификатор, например `my-game`. */
  readonly id: string;

  /** Человекочитаемое имя. */
  readonly name: string;

  /** Сколько игроков требуется. `undefined` — правила допускают любое число. */
  readonly playerCount?: number;

  /** Топология, без которой правила не работают. */
  readonly requiredTopology?: string;

  /** Создаёт начальное состояние партии. */
  createInitialState(
    gameId: EntityId,
    players: readonly PlayerId[],
    topology: Topology
  ): GameState;

  /**
   * Все ходы, доступные игроку в этом состоянии.
   *
   * Возвращает уже отфильтрованные ходы: если в шахматах ход оставляет
   * короля под шахом, его здесь быть не должно. Ядро не досматривает.
   */
  generateMoves(state: GameState, player: PlayerId): readonly Move[];

  /**
   * Результат хода. Вызывается только для ходов из `generateMoves`;
   * возврат `null` означает, что правила не смогли его разрешить
   * (например, фигуры уже нет на доске).
   */
  resolveMove(state: GameState, move: Move): MoveEffect | null;

  /** Итог партии в этом состоянии: победа, ничья или `null`, если игра идёт. */
  checkGameOver(state: GameState): GameResult | null;
}

/**
 * Проверяет, что ход входит в список допустимых для текущего игрока.
 * Сравнение идёт по идентификатору фигуры и позициям.
 */
export function isMoveAvailable(
  ruleset: RuleSet,
  state: GameState,
  move: Move
): boolean {
  return ruleset
    .generateMoves(state, state.currentPlayer)
    .some((candidate) => sameMove(candidate, move));
}

/** Два хода считаются одним и тем же, если совпадают id, фигура и позиции. */
export function sameMove(a: Move, b: Move): boolean {
  return (
    a.id === b.id &&
    a.pieceId === b.pieceId &&
    positionsMatch(a.from, b.from) &&
    positionsMatch(a.to, b.to)
  );
}

function positionsMatch(a: Move['from'], b: Move['from']): boolean {
  return (
    a.coords.length === b.coords.length &&
    a.coords.every((coord, index) => coord === b.coords[index])
  );
}

/** Доска, которую правила ожидают получить в начале. Проверка для отладки. */
export function assertRulesetFitsTopology(ruleset: RuleSet, board: Board): void {
  if (ruleset.requiredTopology && ruleset.requiredTopology !== board.topology.id) {
    throw new Error(
      `Ruleset "${ruleset.id}" requires topology "${ruleset.requiredTopology}", but board uses "${board.topology.id}"`
    );
  }
}
