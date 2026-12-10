import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

import Layout from './Layout.astro';

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(Layout, { props });
};

describe('Layout.astro favicons pass-through', () => {
  it('hands a consumer-supplied favicon to the head', async () => {
    const html = await render({
      favicons: { ico: '/consumer/favicon.ico', svg: { src: '/consumer/favicon.svg' } },
    });
    expect(html).toContain('href="/consumer/favicon.ico"');
    expect(html).toContain('href="/consumer/favicon.svg"');
  });

  it('keeps the kit favicon when no override is passed', async () => {
    const html = await render();
    expect(html).toContain('rel="shortcut icon"');
    expect(html).not.toContain('/consumer/');
  });
});
