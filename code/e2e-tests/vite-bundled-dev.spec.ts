import { promises as fs } from 'node:fs';
import { join } from 'node:path';

import { expect, test } from '@playwright/test';

const storybookUrl = process.env.STORYBOOK_URL || 'http://localhost:8001';
const sandboxDir = process.env.STORYBOOK_SANDBOX_DIR || '';
const templateName = process.env.STORYBOOK_TEMPLATE_NAME || '';
const isStorybookDev = process.env.STORYBOOK_TYPE === 'dev';
const isBundledDev = process.env.STORYBOOK_VITE_BUNDLED_DEV === 'true';

const buttonStoryPath = sandboxDir && join(sandboxDir, 'src', 'stories', 'Button.stories.ts');

test.describe('Vite bundled dev', () => {
  test.skip(!sandboxDir, 'Set STORYBOOK_SANDBOX_DIR to run bundled dev tests');
  test.skip(!isStorybookDev, 'Bundled dev HMR is only applicable in dev mode');
  test.skip(!isBundledDev, 'Set STORYBOOK_VITE_BUNDLED_DEV=true to run bundled dev tests');
  test.skip(templateName !== 'react-vite/default-ts', 'Only run this test for react-vite sandbox');

  test('updates the rendered story through HMR without navigating the iframe', async ({ page }) => {
    const original = await fs.readFile(buttonStoryPath, 'utf8');
    const updatedLabel = `Button bundled dev HMR ${Date.now()}`;

    await page.goto(`${storybookUrl}/iframe.html?id=example-button--primary&viewMode=story`);
    await page.getByRole('button', { name: 'Button' }).waitFor({ timeout: 15_000 });

    let navigationsAfterEdit = 0;
    page.on('framenavigated', (frame) => {
      if (frame === page.mainFrame()) {
        navigationsAfterEdit += 1;
      }
    });

    try {
      await fs.writeFile(
        buttonStoryPath,
        original.replace("label: 'Button'", `label: '${updatedLabel}'`)
      );

      await page.getByRole('button', { name: updatedLabel }).waitFor({ timeout: 30_000 });
      await page.waitForTimeout(1_000);

      expect(navigationsAfterEdit).toBe(0);
    } finally {
      await fs.writeFile(buttonStoryPath, original);
    }
  });
});
