import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';

import Favicons from './Favicons.astro';

const render = async (props: Record<string, unknown> = {}) => {
  const container = await AstroContainer.create();
  return container.renderToString(Favicons, { props });
};

const href = (html: string, rel: string) => {
  const m = html.match(new RegExp(`<link[^>]*rel="${rel}"[^>]*href="([^"]*)"`, 'g'));
  if (m) return m.map((tag) => tag.replace(/^.*href="([^"]*)".*$/, '$1'));
  // Astro may emit attributes in either order
  const m2 = html.match(new RegExp(`<link[^>]*href="([^"]*)"[^>]*rel="${rel}"`, 'g'));
  return m2 ? m2.map((tag) => tag.replace(/^.*href="([^"]*)".*$/, '$1')) : [];
};

describe('Favicons.astro (rendered)', () => {
  it('renders the kit default shortcut, svg and apple-touch icons', async () => {
    const html = await render();
    expect(href(html, 'shortcut icon')).toHaveLength(1);
    expect(html).toContain('rel="icon"');
    expect(html).toContain('type="image/svg+xml"');
    expect(href(html, 'apple-touch-icon')).toHaveLength(1);
    expect(html).toContain('sizes="180x180"');
  });

  it('keeps mask-icon and theme-color behaviour', async () => {
    const html = await render({ maskIconColor: '#123456', themeColor: '#654321' });
    expect(html).toContain('color="#123456"');
    expect(html).toContain('content="#654321"');
    const bare = await render({ maskIconColor: null, themeColor: null });
    expect(bare).not.toContain('rel="mask-icon"');
    expect(bare).not.toContain('theme-color');
  });

  it('uses consumer-supplied icons instead of the defaults', async () => {
    const defaults = await render();
    const html = await render({
      icons: {
        ico: '/consumer/favicon.ico',
        svg: { src: '/consumer/favicon.svg' },
        appleTouch: { src: '/consumer/apple-touch-icon.png' },
      },
    });
    expect(html).toContain('href="/consumer/favicon.ico"');
    expect(html).toContain('href="/consumer/favicon.svg"');
    expect(html).toContain('href="/consumer/apple-touch-icon.png"');
    for (const def of [
      ...href(defaults, 'shortcut icon'),
      ...href(defaults, 'apple-touch-icon'),
    ]) {
      expect(html).not.toContain(`href="${def}"`);
    }
    const defaultSvg = defaults.match(/<link[^>]*type="image\/svg\+xml"[^>]*href="([^"]*)"/)
      ?? defaults.match(/<link[^>]*href="([^"]*)"[^>]*type="image\/svg\+xml"/);
    expect(defaultSvg).not.toBeNull();
    if (defaultSvg) expect(html).not.toContain(`href="${defaultSvg[1]}"`);
  });

  it('falls back per-key when only some icons are overridden', async () => {
    const html = await render({ icons: { svg: { src: '/consumer/only.svg' } } });
    expect(html).toContain('href="/consumer/only.svg"');
    expect(href(html, 'shortcut icon')).toHaveLength(1);
    expect(href(html, 'apple-touch-icon')).toHaveLength(1);
  });
});
