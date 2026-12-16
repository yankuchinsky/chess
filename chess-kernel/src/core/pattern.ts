import { PieceType } from './types';

/**
 * Описание типа фигуры. Ядро его не интерпретирует — это данные,
 * которыми пользуется правила.
 */
export interface PieceDefinition {
  readonly type: PieceType;
  /** Отображаемое имя, например «конь». */
  readonly name: string;
  /** Стоимость для оценки позиции в ИИ. Необязательна. */
  readonly value?: number;
  /** Данные конкретной игры, непрозрачные для ядра. */
  readonly metadata?: Readonly<Record<string, unknown>>;
}

/**
 * Условие, при котором направление доступно.
 * Тип условия — строка: `'first-move'`, `'not-attacked'`, что угодно.
 * Разбирает их правила, а не ядро.
 */
export interface MovementCondition {
  readonly type: string;
  readonly params?: Readonly<Record<string, unknown>>;
}

/**
 * Одно направление движения с необязательными границами по числу шагов.
 */
export interface DirectionSpec {
  readonly delta: readonly number[];
  readonly minSteps?: number;
  readonly maxSteps?: number;
  readonly conditions?: readonly MovementCondition[];
}

/**
 * Шаблон движения фигуры: куда и насколько она может пойти.
 *
 * Описывает геометрию, а не легальность: «конь ходит буквой Г» — это шаблон,
 * а «нельзя оставлять короля под шахом» — это проверка правил.
 */
export interface MovementPattern {
  readonly id: string;
  readonly directions: readonly DirectionSpec[];
  /** Скользящая фигура проходит линию до первой преграды. */
  readonly isSliding: boolean;
  /** Может ли фигура бить. */
  readonly canCapture: boolean;
  /** Может ли фигура вставать на пустую клетку. */
  readonly canMoveEmpty: boolean;
  /** Данные правил, непрозрачные для ядра. */
  readonly metadata?: Readonly<Record<string, unknown>>;
}
