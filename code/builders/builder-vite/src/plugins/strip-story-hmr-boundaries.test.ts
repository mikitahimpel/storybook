import { describe, expect, it } from 'vitest';

import { stripStoryHMRBoundary } from './strip-story-hmr-boundaries.ts';

async function transformStory(command: 'build' | 'serve', experimental = {}) {
  const plugin = (await stripStoryHMRBoundary()) as any;
  const source = 'if (import.meta.hot) import.meta.hot.accept();';
  const storyId = `${process.cwd()}/src/Button.stories.tsx`;

  plugin.configResolved({ command, experimental });

  return plugin.transform.handler(source, storyId);
}

describe('stripStoryHMRBoundary', () => {
  it('removes story HMR boundaries in standard dev mode', async () => {
    const result = await transformStory('serve');

    expect(result?.code).toContain('hmrBoundaryNoop');
  });

  it('injects Storybook story refresh handling in bundled dev mode', async () => {
    const result = await transformStory('serve', { bundledDev: true });

    expect(result?.code).toContain('import.meta.hot.accept((newModule) => {');
    expect(result?.code).toContain(
      'window.__STORYBOOK_PREVIEW__?.onStoriesChanged?.({ importFn })'
    );
    expect(result?.code).toContain('path === "./src/Button.stories.tsx" && newModule');
  });

  it('removes story HMR boundaries in build mode when bundledDev is configured', async () => {
    const result = await transformStory('build', { bundledDev: true });

    expect(result?.code).toContain('hmrBoundaryNoop');
    expect(result?.code).not.toContain('window.__STORYBOOK_PREVIEW__?.onStoriesChanged');
  });
});
