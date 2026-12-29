# @joyful.tools/edge-image

HTML-to-SVG and PNG image rendering for Cloudflare Workers (`workerd`) and Node.js, powered by Satori (`satori/standalone` + `layout.wasm`) and `@resvg/resvg-wasm`.

- Conditional package exports automatically select static `.wasm` imports on Cloudflare Workers (`workerd` / `edge-light`) and filesystem WASM loading on Node.js
- Frees Resvg WASM allocations deterministically after every render to prevent linear memory leaks
- Configurable Twemoji SVG loader (with option to disable remote fetches)
- Runtime-agnostic `@joyful.tools/edge-image/core` subpath for custom WASM initializers

## Install

```bash
pnpm add @joyful.tools/edge-image
```

## Quick Start

```ts
import { createImage } from '@joyful.tools/edge-image';

export async function renderOgImage(fontBuffer: ArrayBuffer): Promise<Response> {
  const image = await createImage({
    element:
      '<div style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;background:#111827;color:#f9fafb;font-size:64px;">Hello Edge</div>',
    width: 1200,
    height: 630,
    fonts: [{ name: 'Inter', data: fontBuffer, weight: 700, style: 'normal' }],
  });

  const png = await image.toPng();
  return new Response(png, {
    headers: { 'Content-Type': 'image/png' },
  });
}
```

See [USAGE.md](./USAGE.md) for scaling options, custom emoji loaders, and custom runtime initialization.

## License

MIT
