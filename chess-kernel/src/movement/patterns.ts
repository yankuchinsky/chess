import { PlayerId, Position, createPosition, positionsEqual } from '../core/types';
import { Piece } from '../core/piece';
import { MovementPattern } from '../core/pattern';
import { Board, getPieceAt } from '../space/board';

/**
 * Переопределение направления для конкретного игрока.
 *
 * Генератор не знает семантики фигур. Правила могут подставить свой маппер,
 * чтобы перевести абстрактное «вперёд» в реальное смещение на доске —
 * например, для пешек, идущих в разные стороны. Без маппера смещения
 * используются как есть, что верно для симметричных фигур и нестандартных
 * топологий.
 */
export type DirectionMapper = (
  delta: readonly number[],
  owner: PlayerId
) => readonly number[];

/** Маппер по умолчанию: смещения абсолютны. */
export const identityDirectionMapper: DirectionMapper = (delta) => delta;

/** Всё, что нужно генератору, чтобы построить ходы одной фигуры. */
export interface MovementContext {
  readonly board: Board;
  /** Фигура, для которой строятся ходы. */
  readonly piece: Piece;
  /** Позиция этой фигуры — доска знает её, сама фигура нет. */
  readonly from: Position;
  /**
   * Подменить фигуру при генерации. Нужно для карт атаки: пешка бьёт по
   * диагонали, хотя ходит вперёд, поэтому её атакованные клетки считаются
   * как для симметричной фигуры.
   */
  readonly pieceOverride?: Piece;
  /** Дополнительно занятые позиции от правил (например, путь рокировки). */
  readonly extraBlocked?: readonly Position[];
  /** Маппер направлений от правил. */
  readonly mapDirection?: DirectionMapper;
}

/**
 * Сдвигает позицию на числовое смещение.
 * Возвращает `null`, если смещение не совпадает по размерности
 * с позицией или координаты не числовые.
 */
export function translatePosition(
  position: Position,
  delta: readonly number[]
): Position | null {
  if (position.coords.length !== delta.length) return null;

  const coords: number[] = [];
  for (let i = 0; i < position.coords.length; i++) {
    coords.push(position.coords[i] + delta[i]);
  }
  return createPosition(...coords);
}

/**
 * Строит все псевдодопустимые цели одного шаблона движения.
 *
 * «Псевдо» — потому что учитывается только геометрия и занятость клеток:
 * - `canMoveEmpty` разрешает встать на пустую клетку;
 * - `canCapture` разрешает бить чужую фигуру;
 * - линия обрывается на первой занятой клетке.
 *
 * Шах, связки и прочие правила проверяются поверх — в правилах игры.
 */
export function generatePatternTargets(
  context: MovementContext,
  pattern: MovementPattern
): Position[] {
  const piece = context.pieceOverride ?? context.piece;
  const targets: Position[] = [];

  for (const spec of pattern.directions) {
    const minSteps = spec.minSteps ?? 1;
    const maxSteps = spec.maxSteps ?? (pattern.isSliding ? Number.MAX_SAFE_INTEGER : 1);
    const delta = context.mapDirection
      ? context.mapDirection(spec.delta, piece.owner)
      : spec.delta;

    let current: Position | null = context.from;

    for (let step = 1; step <= maxSteps; step++) {
      current = current ? translatePosition(current, delta) : null;
      if (!current) break;
      if (!context.board.topology.isValidPosition(current)) break;
      if (isBlockedElsewhere(context, current)) break;

      const occupant = getPieceAt(context.board, current);

      if (occupant) {
        const isEnemy = occupant.owner !== piece.owner;
        if (step >= minSteps && isEnemy && pattern.canCapture) {
          targets.push(current);
        }
        break;
      }

      if (step >= minSteps && pattern.canMoveEmpty) {
        targets.push(current);
      }
    }
  }

  return targets;
}

function isBlockedElsewhere(context: MovementContext, target: Position): boolean {
  return context.extraBlocked?.some((blocked) => positionsEqual(blocked, target)) ?? false;
}

/**
 * Строит цели по всем шаблонам фигуры и помечает, какой шаблон их дал.
 * Метка нужна правилам, чтобы отличить ход от взятия или выбрать
 * превращение.
 */
export function generateAllTargets(
  context: MovementContext,
  patterns: readonly MovementPattern[]
): readonly MovementTarget[] {
  const targets: MovementTarget[] = [];
  for (const pattern of patterns) {
    for (const position of generatePatternTargets(context, pattern)) {
      targets.push({ position, patternId: pattern.id });
    }
  }
  return targets;
}

/** Цель движения вместе с идентификатором шаблона, который её породил. */
export interface MovementTarget {
  readonly position: Position;
  readonly patternId: string;
}
