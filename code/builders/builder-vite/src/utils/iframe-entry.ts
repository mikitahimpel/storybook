import type { ConfigEnv, UserConfig } from 'vite';

import {
  bundlerOptionsKey,
  ensureRolldownOptions,
  type ExperimentalBundledDevConfig,
  isBundledDev,
} from './vite-features.ts';

export function addIframeHtmlEntry(config: UserConfig, iframePath: string) {
  config.build ??= {};

  // TODO: Remove bundlerOptionsKey and use 'rolldownOptions' directly once support for Vite < 8 is dropped
  const build = config.build as Record<string, any>;

  // shared options between rollup/rolldown
  build[bundlerOptionsKey] = {
    ...build[bundlerOptionsKey],
    input: iframePath,
  };

  // necessary rolldown specific overrides
  ensureRolldownOptions(config);
}

export function shouldAddIframeHtmlEntry(
  config: ExperimentalBundledDevConfig,
  command: ConfigEnv['command']
) {
  return command === 'build' || isBundledDev(config, command);
}
