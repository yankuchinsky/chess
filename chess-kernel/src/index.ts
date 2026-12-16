// Примитивы
export {
  EntityId,
  PlayerId,
  PieceType,
  Coordinate,
  Position,
  createPosition,
  positionsEqual,
  serializePosition,
  deserializePosition
} from './core/types';

export { Piece, createPiece, transformPiece } from './core/piece';

// Направления
export {
  Direction,
  DirectionDelta,
  createDirection,
  applyDirection,
  directionsEqual,
  reverseDirection
} from './core/direction';

// Описание шаблонов движения
export {
  PieceDefinition,
  MovementCondition,
  DirectionSpec,
  MovementPattern
} from './core/pattern';

// Контракт игры
export {
  RuleSet,
  MoveEffect,
  isMoveAvailable,
  sameMove,
  assertRulesetFitsTopology
} from './core/ruleset';

// Пространство
export { Topology } from './space/topology';

export {
  Cell,
  TerrainType,
  Board,
  PlacedPiece,
  BoardMutation,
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
export {
  Move,
  MoveMetadata,
  StateMetadata,
  GamePhase,
  GameResult,
  GameState,
  createMove,
  createGameState,
  nextPlayer
} from './state/game-state';

// Ведение партии
export {
  MoveOutcome,
  MoveRejection,
  playMove,
  applyEffect,
  finishGame,
  legalMoves
} from './state/play';

// Генератор движения
export {
  DirectionMapper,
  MovementContext,
  MovementTarget,
  identityDirectionMapper,
  translatePosition,
  generatePatternTargets,
  generateAllTargets
} from './movement/patterns';
