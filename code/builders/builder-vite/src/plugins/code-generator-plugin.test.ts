import { describe, expect, it } from 'vitest';

import { addIframeHtmlEntry, shouldAddIframeHtmlEntry } from '../utils/iframe-entry.ts';
import { bundlerOptionsKey } from '../utils/vite-features.ts';

describe('codeGeneratorPlugin iframe entry config', () => {
  it('adds iframe.html as an entry', () => {
    const config: any = {};

    addIframeHtmlEntry(config, '/tmp/iframe.html');

    expect(config).toHaveProperty(['build', bundlerOptionsKey, 'input'], '/tmp/iframe.html');
  });

  it('uses iframe.html as an entry in build mode', () => {
    expect(shouldAddIframeHtmlEntry({}, 'build')).toBe(true);
  });

  it('uses iframe.html as an entry in bundled dev mode', () => {
    expect(shouldAddIframeHtmlEntry({ experimental: { bundledDev: true } }, 'serve')).toBe(true);
  });

  it('does not use iframe.html as an entry in standard dev mode', () => {
    expect(shouldAddIframeHtmlEntry({}, 'serve')).toBe(false);
  });
});
