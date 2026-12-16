/**
 * Идентификатор любой сущности в игре: фигуры, хода, партии.
 */
export type EntityId = string;

/**
 * Идентификатор игрока (стороны). Ядро не накладывает ограничений
 * на количество игроков и их имена.
 */
export type PlayerId = string;

/**
 * Тип фигуры. Ядро не придаёт этому значению смысла: `'knight'`
 * для него такая же строка, как `'dancer'` или `'dragon'`.
 */
export type PieceType = string;

/**
 * Числовые координаты точки в пространстве доски.
 * Длина массива равна размерности топологии.
 */
export type Coordinate = readonly number[];

/**
 * Позиция на доске. Не зависит от формы доски: квадратная,
 * гексагональная и произвольная топологии используют один тип.
 */
export interface Position {
  readonly coords: Coordinate;
}

/**
 * Создаёт неизменяемую позицию.
 */
export function createPosition(...coords: number[]): Position {
  return Object.freeze({ coords: Object.freeze(coords) });
}

/**
 * Сравнивает две позиции покомпонентно.
 */
export function positionsEqual(a: Position, b: Position): boolean {
  if (a === b) return true;
  if (a.coords.length !== b.coords.length) return false;
  return a.coords.every((coord, index) => coord === b.coords[index]);
}

/**
 * Сериализует позицию в строковый ключ для хранения в `Map`.
 */
export function serializePosition(position: Position): string {
  return position.coords.join(':');
}

/**
 * Восстанавливает позицию из ключа, созданного `serializePosition`.
 */
export function deserializePosition(key: string): Position {
  return createPosition(...key.split(':').map(Number));
}
