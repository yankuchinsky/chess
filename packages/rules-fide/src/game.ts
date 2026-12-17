import { RectangularTopology, legalMoves, playMove } from '@chess-kernel/core';
import type { EntityId, GameState, Move, MoveOutcome, PlayerId, Topology } from '@chess-kernel/core';
import { FideChessRuleSet } from './index';
import { deserializeFideState, serializeFideState } from './serialization';

export interface FideGameOptions {
  readonly gameId?: EntityId;
  readonly players?: readonly [PlayerId, PlayerId];
  readonly topology?: Topology;
}

/** Public game facade for clients. Rules and state transitions stay inside rules-fide/core. */
export class FideGame {
  readonly rules: FideChessRuleSet;
  readonly gameId: EntityId;
  readonly players: readonly [PlayerId, PlayerId];
  readonly topology: Topology;
  private current: GameState;
  private snapshots: GameState[];

  constructor(options: FideGameOptions = {}) {
    this.rules = new FideChessRuleSet();
    this.gameId = options.gameId ?? 'fide-game';
    this.players = options.players ?? ['white', 'black'];
    this.topology = options.topology ?? new RectangularTopology(8, 8);
    this.current = this.rules.createInitialState(this.gameId, this.players, this.topology);
    this.snapshots = [this.current];
  }

  get state(): GameState {
    return this.current;
  }

  /** Immutable snapshots, exposed for notation adapters and diagnostics. */
  get stateHistory(): readonly GameState[] {
    return this.snapshots;
  }

  get legalMoves(): readonly Move[] {
    return legalMoves(this.rules, this.current);
  }

  get canUndo(): boolean {
    return this.snapshots.length > 1;
  }

  toFen(): string {
    return this.rules.toFen(this.current);
  }

  loadFen(fen: string): void {
    this.current = this.rules.fromFen(fen, this.gameId, this.players, this.topology);
    this.snapshots = [this.current];
  }

  serialize(): string {
    return serializeFideState(this.current);
  }

  loadSerialized(serialized: string): void {
    this.current = deserializeFideState(serialized, this.topology);
    this.snapshots = [this.current];
  }

  movesForPiece(pieceId: EntityId): readonly Move[] {
    return this.legalMoves.filter((move) => move.pieceId === pieceId);
  }

  isInCheck(player: PlayerId): boolean {
    return this.rules.isInCheck(this.current, player);
  }

  play(move: Move): MoveOutcome {
    const outcome = playMove(this.rules, this.current, move);
    if (outcome.ok) {
      this.current = outcome.state;
      this.snapshots.push(this.current);
    }
    return outcome;
  }

  undo(): boolean {
    if (this.snapshots.length <= 1) return false;
    this.snapshots.pop();
    this.current = this.snapshots[this.snapshots.length - 1];
    return true;
  }

  restart(): void {
    this.current = this.rules.createInitialState(this.gameId, this.players, this.topology);
    this.snapshots = [this.current];
  }
}
