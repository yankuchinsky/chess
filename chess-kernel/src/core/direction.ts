import { Coordinate, Position, createPosition } from './types';

/**
 * Смещение вдоль осей пространства.
 * Для квадратной доски `[1, 0]` — шаг вправо,
 * для гексагональной (axial) `[1, -1]` — на юго-восток.
 */
export type DirectionDelta = readonly number[];

/**
 * Направление, применимое в любом координатном пространстве.
 */
export interface Direction {
  readonly delta: DirectionDelta;
  /** Необязательный идентификатор — только для отладки и логов. */
  readonly id?: string;
}

/**
 * Создаёт направление из компонентов смещения.
 */
export function createDirection(...delta: number[]): Direction {
  return Object.freeze({ delta: Object.freeze(delta) });
}

/**
 * Сдвигает позицию на `steps` шагов в заданном направлении.
 * Сложение покомпонентное, без знания о границах доски:
 * проверка допустимости позиции — забота топологии.
 */
export function applyDirection(
  position: Position,
  direction: Direction,
  steps: number = 1
): Position {
  const coords = position.coords.map(
    (coord, index) => coord + (direction.delta[index] ?? 0) * steps
  );
  return createPosition(...coords);
}

/**
 * Проверяет, что два направления задают одно и то же смещение.
 */
export function directionsEqual(a: Direction, b: Direction): boolean {
  if (a.delta.length !== b.delta.length) return false;
  return a.delta.every((delta, index) => delta === b.delta[index]);
}

/**
 * Возвращает противоположное направление.
 */
export function reverseDirection(direction: Direction): Direction {
  const delta: Coordinate = Object.freeze(direction.delta.map((d) => -d));
  return Object.freeze({
    delta,
    id: direction.id ? `rev_${direction.id}` : undefined
  });
}
