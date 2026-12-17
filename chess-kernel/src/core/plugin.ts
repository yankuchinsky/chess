import type { RuleSet } from './ruleset';

/** Version of the generic plugin contract exposed by the kernel. */
export const CORE_API_VERSION = '0.1.0';

/** Metadata and factory required from a statically registered rules plugin. */
export interface RulesPluginDescriptor {
  readonly id: string;
  readonly name: string;
  readonly version: string;
  readonly coreApiVersion: string;
  readonly capabilities?: readonly string[];
  createRuleset(): RuleSet;
}

export function assertPluginCompatible(plugin: RulesPluginDescriptor): void {
  if (plugin.coreApiVersion !== CORE_API_VERSION) {
    throw new Error(
      `Plugin "${plugin.id}" requires core API ${plugin.coreApiVersion}, but ${CORE_API_VERSION} is installed`
    );
  }
}
