import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { MarkdownRenderer } from '@astrojs/markdown-remark';
import { markdownProcessor } from './frontmatter';

// Why this test exists: CI never rendered any markdown — `astro build` compiles
// this repo's own pages but nothing in the kit's test suite exercised the
// markdown pipeline, so readingTimeRemarkPlugin, responsiveTablesRehypePlugin and
// lazyImagesRehypePlugin had zero coverage while being the deprecated-config
// surface migrated in issue #23. This fixture renders a fixed markdown string
// through the REAL pipeline (`markdownProcessor` — the exact processor instance
// the kit's astro.config.ts passes to `markdown.processor`, via its public
// `createRenderer()` API exported by @astrojs/markdown-remark 7.x) and asserts
// each plugin's observable effect on the output. Assertion (d) pins the config's
// use of that shared instance, since the processor is constructed in
// frontmatter.ts and the config only references it.
//
// Mutation: removing lazyImagesRehypePlugin from markdownPlugins makes (c) fail by assertion.
// Mutation: changing astro.config.ts to processor: unified() (dropping the kit plugins) makes this fail by assertion.

const MARKDOWN_FIXTURE = `${'word '.repeat(300)}

| Name | Value |
| ---- | ----- |
| a    | 1     |

![Alt text](https://example.com/image.png)
`;

describe('markdown pipeline — plugin smoke fixture (issue #23)', () => {
  let renderer: MarkdownRenderer;
  let code: string;
  let frontmatter: Record<string, unknown>;

  beforeAll(async () => {
    renderer = await markdownProcessor.createRenderer({});
    const result = await renderer.render(MARKDOWN_FIXTURE);
    code = result.code;
    frontmatter = result.metadata.frontmatter;
  });

  it('(a) readingTimeRemarkPlugin sets a positive integer readingTime in frontmatter', () => {
    expect(frontmatter).toHaveProperty('readingTime');
    expect(Number.isInteger(frontmatter.readingTime)).toBe(true);
    expect(frontmatter.readingTime as number).toBeGreaterThanOrEqual(1);
  });

  it('(b) responsiveTablesRehypePlugin wraps tables in <div style="overflow:auto">', () => {
    expect(code).toMatch(/<div style="overflow:auto">\s*<table/);
  });

  it('(c) lazyImagesRehypePlugin adds loading="lazy" to images', () => {
    expect(code).toMatch(/<img[^>]*loading="lazy"/);
  });

  it('(d) astro.config.ts wires the shared markdownProcessor into markdown.processor', () => {
    const configPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../astro.config.ts');
    const configText = readFileSync(configPath, 'utf8');
    expect(configText).toMatch(/processor:\s*markdownProcessor/);
  });
});
