import { Position, createPosition } from '../core/types';
import { Topology } from './topology';

/**
 * Прямоугольная доска (8×8, 10×8, …).
 * Подходит для шахмат, шашек, сёги и любой игры на квадратной сетке.
 */
export class RectangularTopology implements Topology {
  readonly id: string;
  readonly name: string;
  readonly dimensions = 2;
  readonly width: number;
  readonly height: number;

  constructor(width: number, height: number, id?: string) {
    if (width <= 0 || height <= 0) {
      throw new Error(`Board size must be positive, got ${width}×${height}`);
    }
    this.width = width;
    this.height = height;
    this.id = id ?? `rect-${width}x${height}`;
    this.name = `${width}×${height} Rectangle`;
  }

  isValidPosition(position: Position): boolean {
    if (position.coords.length !== 2) return false;
    const [file, rank] = position.coords;
    return file >= 0 && file < this.width && rank >= 0 && rank < this.height;
  }

  getAllPositions(): readonly Position[] {
    const positions: Position[] = [];
    for (let rank = 0; rank < this.height; rank++) {
      for (let file = 0; file < this.width; file++) {
        positions.push(createPosition(file, rank));
      }
    }
    return positions;
  }

  getNeighbors(position: Position): readonly Position[] {
    if (!this.isValidPosition(position)) return [];
    const [file, rank] = position.coords;

    const deltas: readonly (readonly [number, number])[] = [
      [-1, -1], [0, -1], [1, -1],
      [-1, 0], [1, 0],
      [-1, 1], [0, 1], [1, 1]
    ];

    const neighbors: Position[] = [];
    for (const [df, dr] of deltas) {
      const candidate = createPosition(file + df, rank + dr);
      if (this.isValidPosition(candidate)) neighbors.push(candidate);
    }
    return neighbors;
  }

  distance(from: Position, to: Position): number {
    const [f1, r1] = from.coords;
    const [f2, r2] = to.coords;
    return Math.max(Math.abs(f2 - f1), Math.abs(r2 - r1));
  }
}

/**
 * Гексагональная доска в осевых координатах.
 * Радиус 1 — 7 клеток, 2 — 19, 3 — 37.
 */
export class HexagonalTopology implements Topology {
  readonly id: string;
  readonly name: string;
  readonly dimensions = 2;
  readonly radius: number;

  constructor(radius: number, id?: string) {
    if (radius < 0) {
      throw new Error(`Hex radius must be non-negative, got ${radius}`);
    }
    this.radius = radius;
    this.id = id ?? `hex-r${radius}`;
    this.name = `Hexagon (radius ${radius})`;
  }

  isValidPosition(position: Position): boolean {
    if (position.coords.length !== 2) return false;
    const [q, r] = position.coords;
    return (
      Math.abs(q) <= this.radius &&
      Math.abs(r) <= this.radius &&
      Math.abs(q + r) <= this.radius
    );
  }

  getAllPositions(): readonly Position[] {
    const positions: Position[] = [];
    for (let q = -this.radius; q <= this.radius; q++) {
      const rMin = Math.max(-this.radius, -q - this.radius);
      const rMax = Math.min(this.radius, -q + this.radius);
      for (let r = rMin; r <= rMax; r++) {
        positions.push(createPosition(q, r));
      }
    }
    return positions;
  }

  getNeighbors(position: Position): readonly Position[] {
    if (!this.isValidPosition(position)) return [];
    const [q, r] = position.coords;

    const deltas: readonly (readonly [number, number])[] = [
      [1, 0], [1, -1], [0, -1],
      [-1, 0], [-1, 1], [0, 1]
    ];

    const neighbors: Position[] = [];
    for (const [dq, dr] of deltas) {
      const candidate = createPosition(q + dq, r + dr);
      if (this.isValidPosition(candidate)) neighbors.push(candidate);
    }
    return neighbors;
  }

  distance(from: Position, to: Position): number {
    const [q1, r1] = from.coords;
    const [q2, r2] = to.coords;
    const [x1, z1] = [q1, r1];
    const [x2, z2] = [q2, r2];
    const y1 = -x1 - z1;
    const y2 = -x2 - z2;
    return (Math.abs(x2 - x1) + Math.abs(y2 - y1) + Math.abs(z2 - z1)) / 2;
  }
}

/**
 * Произвольное пространство из явного списка позиций.
 * Используется для неровных карт, островов и полей с препятствиями.
 */
export class CustomTopology implements Topology {
  readonly id: string;
  readonly name: string;
  readonly dimensions: number;
  private readonly validPositions: Set<string>;
  private readonly positionList: readonly Position[];
  private readonly neighborMap: ReadonlyMap<string, readonly Position[]>;

  constructor(
    positions: readonly Position[],
    neighbors: ReadonlyMap<string, readonly Position[]>,
    id: string,
    name: string
  ) {
    this.id = id;
    this.name = name;
    this.positionList = Object.freeze([...positions]);
    this.neighborMap = neighbors;
    this.dimensions = positions[0]?.coords.length ?? 0;
    this.validPositions = new Set(positions.map((p) => p.coords.join(':')));
  }

  isValidPosition(position: Position): boolean {
    return this.validPositions.has(position.coords.join(':'));
  }

  getAllPositions(): readonly Position[] {
    return this.positionList;
  }

  getNeighbors(position: Position): readonly Position[] {
    return this.neighborMap.get(position.coords.join(':')) ?? [];
  }
}
