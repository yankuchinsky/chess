/**
 * Unique identifier for any entity in the game
 */
export type EntityId = string;

/**
 * Player identifier - engine doesn't know about relationships, just IDs
 */
export type PlayerId = string;

/**
 * Piece type identifier (e.g., 'pawn', 'knight', 'dragon', 'queen')
 * Engine doesn't know what these mean - ruleset defines behavior
 */
export type PieceType = string;
