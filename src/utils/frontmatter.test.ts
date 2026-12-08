import { describe, it, expect, beforeAll } from 'vitest';
import type { MarkdownRenderer } from '@astrojs/markdown-remark';
import astroConfig from '../../astro.config';

// Why this test exists: CI never rendered any markdown — `astro build` compiles
// this repo's own pages but nothing in the kit's test suite exercised the
// markdown pipeline, so readingTimeRemarkPlugin, responsiveTablesRehypePlugin and
// lazyImagesRehypePlugin had zero coverage while being the deprecated-config
// surface migrated in issue #23. This fixture renders a fixed markdown string
// through the REAL pipeline — the `markdown.processor` the kit's own
// astro.config.ts exports, via its public `createRenderer()` API from
// @astrojs/markdown-remark 7.x — and asserts each plugin's observable effect on
// the output, so a config that drops the kit plugins turns (a)-(c) red.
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
    const processor = astroConfig.markdown?.processor;
    if (!processor) throw new Error('astro.config.ts sets no markdown.processor');
    renderer = await processor.createRenderer({});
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

});
