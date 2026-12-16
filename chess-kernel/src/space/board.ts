import { EntityId, Position, serializePosition } from '../core/types';
import { Piece } from '../core/piece';
import { Topology } from './topology';

/**
 * Клетка доски. Хранит то, что относится к месту, а не к фигуре:
 * саму позицию, стоящую здесь фигуру и необязательный рельеф.
 *
 * Фигура копируется внутрь клетки, но остаётся той же сущностью:
 * `cell.piece.id` совпадает с ключом в `Board.pieces`.
 */
export interface Cell {
  readonly position: Position;
  readonly piece?: Piece;
  /** Рельеф, если правила игры его используют (гора, вода, …). */
  readonly terrain?: TerrainType;
}

/** Рельеф местности. Ядро не придаёт значения, это строка. */
export type TerrainType = string;

/** Создаёт клетку; обычно вызывается доской, а не прикладным кодом. */
export function createCell(
  position: Position,
  piece?: Piece,
  terrain?: TerrainType
): Cell {
  return Object.freeze({ position, piece, terrain });
}

/** Возвращает копию клетки с другой фигурой. */
export function setCellPiece(cell: Cell, piece?: Piece): Cell {
  return createCell(cell.position, piece, cell.terrain);
}

/**
 * Неизменяемая доска.
 *
 * Доска — **единственный** владелец размещения фигур. `Piece` не хранит
 * позицию, поэтому «где стоит фигура» можно узнать только здесь.
 * Это даёт бесплатно сценарии вроде Crazyhouse: фигура «в руке» просто
 * отсутствует в `cells` и `pieces`.
 *
 * Инварианты, которые обязаны выполняться:
 * - ключ каждой клетки равен `serializePosition(cell.position)`;
 * - `pieces` содержит ровно те фигуры, что стоят в клетках, и ни одной лишней;
 * - `cell.piece.id` совпадает с ключом, под которым фигура лежит в `pieces`.
 */
export interface Board {
  readonly topology: Topology;
  /** Клетки по ключу `serializePosition`. */
  readonly cells: ReadonlyMap<string, Cell>;
  /** Фигуры, стоящие на доске, по их `EntityId`. */
  readonly pieces: ReadonlyMap<EntityId, Piece>;
}

/**
 * Возвращает фигуру в указанной позиции или `undefined`.
 */
export function getPieceAt(board: Board, position: Position): Piece | undefined {
  return board.cells.get(serializePosition(position))?.piece;
}

/**
 * Возвращает позицию фигуры или `undefined`, если фигура не на доске.
 */
export function getPositionOf(board: Board, pieceId: EntityId): Position | undefined {
  if (!board.pieces.has(pieceId)) return undefined;
  for (const cell of board.cells.values()) {
    if (cell.piece?.id === pieceId) return cell.position;
  }
  return undefined;
}

/** Все клетки, где может стоять фигура, в порядке обхода доски. */
export function getOccupiedPositions(board: Board): readonly Position[] {
  const positions: Position[] = [];
  for (const cell of board.cells.values()) {
    if (cell.piece) positions.push(cell.position);
  }
  return positions;
}

/**
 * Создаёт пустую доску заданной топологии.
 *
 * `initialPieces` принимает пары «фигура + позиция»: позиция живёт
 * в размещении, а не в самой фигуре.
 */
export function createBoard(
  topology: Topology,
  initialPieces: readonly PlacedPiece[] = []
): Board {
  const cells = new Map<string, Cell>();
  const pieces = new Map<EntityId, Piece>();

  for (const position of topology.getAllPositions() ?? []) {
    cells.set(serializePosition(position), createCell(position));
  }

  for (const { piece, position } of initialPieces) {
    const key = serializePosition(position);
    const cell = cells.get(key);
    if (!cell) {
      throw new Error(
        `Cannot place piece "${piece.id}": position [${position.coords}] is not part of topology "${topology.id}"`
      );
    }
    if (pieces.has(piece.id)) {
      throw new Error(`Duplicate piece id: "${piece.id}"`);
    }
    cells.set(key, setCellPiece(cell, piece));
    pieces.set(piece.id, piece);
  }

  return Object.freeze({
    topology,
    cells,
    pieces
  });
}

/** Фигура вместе с местом, куда её нужно поставить. */
export interface PlacedPiece {
  readonly piece: Piece;
  readonly position: Position;
}

/**
 * Возвращает новую доску, где фигура `pieceId` перенесена в `to`.
 *
 * Если в целевой клетке стоит фигура, она снимается с доски и
 * возвращается в `captured` — вызывающий сам решает, что с ней делать
 * (положить в руку, отправить в сброс, учесть в счёте).
 *
 * Возвращает `null`, если фигура не на доске или целевая позиция
 * не существует.
 */
export function movePieceOnBoard(
  board: Board,
  pieceId: EntityId,
  to: Position
): BoardMutation | null {
  const piece = board.pieces.get(pieceId);
  if (!piece) return null;

  const from = getPositionOf(board, pieceId);
  if (!from) return null;

  const fromKey = serializePosition(from);
  const toKey = serializePosition(to);

  const fromCell = board.cells.get(fromKey);
  const toCell = board.cells.get(toKey);
  if (!fromCell || !toCell) return null;
  if (fromKey === toKey) return null;

  const captured = toCell.piece;

  const cells = new Map(board.cells);
  cells.set(fromKey, setCellPiece(fromCell, undefined));
  cells.set(toKey, setCellPiece(toCell, piece));

  const pieces = new Map(board.pieces);
  if (captured) pieces.delete(captured.id);

  return Object.freeze({
    board: Object.freeze({ topology: board.topology, cells, pieces }),
    captured
  });
}

/** Результат изменения доски: новая доска и снятая фигура, если была. */
export interface BoardMutation {
  readonly board: Board;
  readonly captured?: Piece;
}

/**
 * Ставит фигуру на доску. Используется, например, при возврате
 * фигуры из руки (Crazyhouse) или при начальной расстановке.
 *
 * Возвращает `null`, если позиция не существует или уже занята.
 */
export function placePieceOnBoard(
  board: Board,
  piece: Piece,
  position: Position
): Board | null {
  const key = serializePosition(position);
  const cell = board.cells.get(key);
  if (!cell || cell.piece) return null;
  if (board.pieces.has(piece.id)) return null;

  const cells = new Map(board.cells);
  cells.set(key, setCellPiece(cell, piece));

  const pieces = new Map(board.pieces);
  pieces.set(piece.id, piece);

  return Object.freeze({ topology: board.topology, cells, pieces });
}

/**
 * Убирает фигуру с доски и возвращает новую доску вместе с ней.
 * Возвращает `null`, если фигуры на доске нет.
 */
export function removePieceFromBoard(
  board: Board,
  pieceId: EntityId
): BoardMutation | null {
  const piece = board.pieces.get(pieceId);
  if (!piece) return null;

  const position = getPositionOf(board, pieceId);
  if (!position) return null;

  const key = serializePosition(position);
  const cell = board.cells.get(key);
  if (!cell) return null;

  const cells = new Map(board.cells);
  cells.set(key, setCellPiece(cell, undefined));

  const pieces = new Map(board.pieces);
  pieces.delete(pieceId);

  return Object.freeze({
    board: Object.freeze({ topology: board.topology, cells, pieces }),
    captured: piece
  });
}

/**
 * Проверяет инварианты доски. Полезна в тестах и при отладке:
 * молчаливое рассогласование `cells` и `pieces` — источник трудноуловимых ошибок.
 */
export function validateBoard(board: Board): readonly string[] {
  const problems: string[] = [];

  for (const [key, cell] of board.cells) {
    if (serializePosition(cell.position) !== key) {
      problems.push(`Cell key "${key}" does not match position [${cell.position.coords}]`);
    }
    if (cell.piece && !board.pieces.has(cell.piece.id)) {
      problems.push(`Cell "${key}" holds piece "${cell.piece.id}" missing from pieces map`);
    }
    if (cell.piece && board.pieces.get(cell.piece.id) !== cell.piece) {
      problems.push(`Cell "${key}" and pieces map disagree about piece "${cell.piece.id}"`);
    }
  }

  for (const [id, piece] of board.pieces) {
    const position = getPositionOf(board, id);
    if (!position) {
      problems.push(`Piece "${piece.id}" is in pieces map but not on any cell`);
    }
  }

  return Object.freeze(problems);
}
