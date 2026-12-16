import { Position } from '../core/types';

/**
 * Форма игрового пространства.
 *
 * Топология отвечает ровно на два вопроса: какие позиции существуют
 * и какие из них соседние. Она ничего не знает о фигурах, правилах
 * и о том, как ходят фигуры.
 */
export interface Topology {
  /** Уникальный идентификатор, например `rect-8x8`. */
  readonly id: string;

  /** Человекочитаемое имя. */
  readonly name: string;

  /** Размерность координатного пространства. */
  readonly dimensions: number;

  /** Существует ли такая позиция на этой доске. */
  isValidPosition(position: Position): boolean;

  /**
   * Все позиции доски — для конечных пространств.
   * `undefined` означает бесконечную доску.
   */
  getAllPositions(): readonly Position[] | undefined;

  /** Соседние позиции, используемые для проверки смежности. */
  getNeighbors(position: Position): readonly Position[];

  /** Метрика расстояния, если топология её определяет. */
  distance?(from: Position, to: Position): number;
}
