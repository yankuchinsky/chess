// Примитивы
export type {
  EntityId,
  PlayerId,
  PieceType,
  Coordinate,
  Position,
} from './core/types';

export {
  createPosition,
  positionsEqual,
  serializePosition,
  deserializePosition
} from './core/types';

export type { Piece } from './core/piece';
export { createPiece, transformPiece } from './core/piece';

// Направления
export type {
  Direction,
  DirectionDelta
} from './core/direction';

export {
  createDirection,
  applyDirection,
  directionsEqual,
  reverseDirection
} from './core/direction';

// Описание шаблонов движения
export type {
  PieceDefinition,
  MovementCondition,
  DirectionSpec,
  MovementPattern
} from './core/pattern';

// Контракт игры
export type {
  RuleSet,
  MoveEffect
} from './core/ruleset';

export type { RulesPluginDescriptor } from './core/plugin';
export { CORE_API_VERSION, assertPluginCompatible } from './core/plugin';

export {
  isMoveAvailable,
  sameMove,
  assertRulesetFitsTopology
} from './core/ruleset';

// Пространство
export type { Topology } from './space/topology';

export type {
  Cell,
  TerrainType,
  Board,
  PlacedPiece,
  BoardMutation
} from './space/board';

export {
  createCell,
  setCellPiece,
  createBoard,
  getPieceAt,
  getPositionOf,
  getOccupiedPositions,
  movePieceOnBoard,
  placePieceOnBoard,
  removePieceFromBoard,
  validateBoard
} from './space/board';

export {
  RectangularTopology,
  HexagonalTopology,
  CustomTopology
} from './space/implementations';

// Состояние партии
export type {
  Move,
  MoveMetadata,
  StateMetadata,
  GamePhase,
  GameResult,
  GameState
} from './state/game-state';

export {
  createMove,
  createGameState,
  nextPlayer
} from './state/game-state';

// Ведение партии
export type {
  MoveOutcome,
  MoveRejection
} from './state/play';

export {
  playMove,
  applyEffect,
  finishGame,
  legalMoves
} from './state/play';

// Генератор движения
export type {
  DirectionMapper,
  MovementContext,
  MovementTarget,
} from './movement/patterns';

export {
  identityDirectionMapper,
  translatePosition,
  generatePatternTargets,
  generateAllTargets
} from './movement/patterns';
