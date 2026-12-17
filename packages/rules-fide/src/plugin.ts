import type { RulesPluginDescriptor } from '@chess-kernel/core';
import { CORE_API_VERSION } from '@chess-kernel/core';
import { FideGame, type FideGameOptions } from './game';
import { FideChessRuleSet } from './index';

export interface FidePluginDescriptor extends RulesPluginDescriptor {
  createGame(options?: FideGameOptions): FideGame;
}

export const fidePlugin: FidePluginDescriptor = Object.freeze({
  id: 'fide-chess',
  name: 'FIDE Chess',
  version: '0.1.0',
  coreApiVersion: CORE_API_VERSION,
  capabilities: ['fen', 'serialization', 'castling', 'en-passant', 'promotion'],
  createRuleset: () => new FideChessRuleSet(),
  createGame: (options?: FideGameOptions) => new FideGame(options)
});

export function createFideGame(options?: FideGameOptions): FideGame {
  return fidePlugin.createGame(options);
}
