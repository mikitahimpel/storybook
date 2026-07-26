import MagicString from 'magic-string';
import { normalize, relative } from 'pathe';
import { dedent } from 'ts-dedent';
import type { Plugin } from 'vite';

import { isBundledDev } from '../utils/vite-features.ts';

const storyHMRBoundaryPattern = /import\.meta\.hot\.accept\w*/;

function getStoryImportPath(id: string) {
  const file = id.split('?')[0];
  const relativePath = normalize(relative(process.cwd(), file));

  return relativePath.startsWith('../') ? relativePath : `./${relativePath}`;
}

function generateBundledDevStoryHMRBoundary(id: string) {
  const storyPath = getStoryImportPath(id);

  return dedent`
    if (import.meta.hot) {
      import.meta.hot.accept((newModule) => {
        const previousImportFn = window.__STORYBOOK_PREVIEW_IMPORT_FN__;
        const importFn = async (path) =>
          path === ${JSON.stringify(storyPath)} && newModule ? newModule : previousImportFn(path);

        window.__STORYBOOK_PREVIEW_IMPORT_FN__ = importFn;
        window.__STORYBOOK_PREVIEW__?.onStoriesChanged?.({ importFn });
      });
    }
  `;
}

/**
 * This plugin removes HMR `accept` calls in story files. Stories should not be treated as hmr
 * boundaries, but vite has a bug which causes them to be treated as boundaries
 * (https://github.com/vitejs/vite/issues/9869).
 *
 * Vite's bundled dev mode needs an explicit story-level boundary so Rolldown can patch the
 * changed module. In that mode, keep Storybook's runtime in sync by refreshing the active story
 * through a wrapped importFn.
 */
export async function stripStoryHMRBoundary() {
  const { createFilter } = await import('vite');

  const include = /\.stories\.(tsx?|jsx?|svelte|vue)$/;
  const filter = createFilter(include);
  let stripBoundaries = true;

  return {
    name: 'storybook:strip-hmr-boundary-plugin',
    enforce: 'post',
    configResolved(config) {
      stripBoundaries = !isBundledDev(config);
    },
    transform: {
      filter: { id: include },
      async handler(src, id) {
        if (!filter(id)) {
          return undefined;
        }

        const s = new MagicString(src);
        if (!stripBoundaries) {
          s.append(`\n${generateBundledDevStoryHMRBoundary(id)}\n`);
        } else {
          s.replace(storyHMRBoundaryPattern, '(function hmrBoundaryNoop(){})');
        }

        return {
          code: s.toString(),
          map: s.generateMap({ hires: true, source: id }),
        };
      },
    },
  } satisfies Plugin;
}
