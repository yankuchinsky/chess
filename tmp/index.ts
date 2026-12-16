// Core types (moved to tmp)
export {
  EntityId,
  PlayerId,
  PieceType,
  Coordinate,
  Position,
  createPosition,
  positionsEqual
} from './core/types';

// Direction utilities
export {
  Direction,
  DirectionDelta,
  createDirection,
  applyDirection,
  directionsEqual,
  reverseDirection
} from './core/direction';

// Piece management
export {
  Piece,
  createPiece,
  movePiece,
  transformPiece
} from './core/piece';

// Ruleset interface
export {
  PieceDefinition,
  MovementPattern,
  DirectionSpec,
  MovementCondition,
  RuleSet
} from './core/ruleset';

// Board and topology
export {
  Cell,
  TerrainType,
  Topology,
  Board,
  createCell,
  setCellPiece,
  serializePosition,
  deserializePosition,
  createBoard,
  getPieceAt,
  movePieceOnBoard,
  placePieceOnBoard,
  removePieceFromBoard
} from './topology/board';

// Built-in topology implementations
export {
  RectangularTopology,
  HexagonalTopology,
  CustomTopology
} from './topology/implementations';

// Game state
export {
  Move,
  MoveMetadata,
  GamePhase,
  GameResult,
  GameState,
  StateMetadata,
  ApplyMoveOptions,
  createMove,
  createGameState,
  applyMove,
  finishGame,
  getMovedPiece,
  getCapturedPiece
} from './state/game-state';

// Movement pattern generator
export {
  MovementContext,
  translatePosition,
  generatePatternTargets,
  generateAllTargets
} from './rulesets/movement';

// Geometry / orientation
export {
  OrientedBoard,
  hasOrientation,
  RectangularOrientation,
  rankAt,
  fileAt
} from './rulesets/geometry';

// Built-in rulesets
export { ChessRuleSet } from './rulesets/chess-ruleset';

// Chess vocabulary
export {
  CHESS_PIECES,
  STANDARD_PIECE_SPECS,
  PROMOTION_TARGETS,
  BACK_RANK_LAYOUT,
  KING_FILE,
  withExtraPieces
} from './rulesets/chess/pieces';

export {
  ChessStateMetadata,
  ChessCastlingRights,
  readChessStateMetadata
} from './rulesets/chess/state';

export {
  ChessMoveMetadata
} from './rulesets/chess/move';

export {
  ChessOrientation,
  BoardExtents,
  ChessRuleSetConfig,
  DEFAULT_CHESS_CONFIG,
  DEFAULT_ORIENTATION,
  DEFAULT_EXTENTS,
  resolveConfig
} from './rulesets/chess/config';

export {
  STANDARD_PATTERNS,
  PAWN_PUSH,
  PAWN_CAPTURE,
  KNIGHT_MOVE,
  BISHOP_MOVE,
  ROOK_MOVE,
  QUEEN_MOVE,
  KING_MOVE,
  PAWN_ATTACK_PROBE,
  FORWARD
} from './rulesets/chess/patterns';
