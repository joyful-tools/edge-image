# Usage Guide

## Rendering PNG and RGBA Pixels

Use `render()` to access the rendered dimensions, RGBA pixel buffer, and PNG bytes:

```ts
import { createImage } from '@joyful.tools/edge-image';

import type { EdgeImageFont, RenderedImageResult } from '@joyful.tools/edge-image';

export async function renderCard(fonts: readonly EdgeImageFont[]): Promise<RenderedImageResult> {
  const image = await createImage({
    element: '<div style="display:flex;width:100%;height:100%;background:#0f172a;color:#ffffff;">Card</div>',
    width: 800,
    height: 400,
    fonts,
    emoji: false,
  });

  return image.render({
    fitTo: { mode: 'width', value: 1600 },
    background: '#0f172a',
  });
}
```

## Custom Emoji Loader

By default, emoji segments are resolved via Twemoji SVGs. Supply `createTwemojiLoader` with a custom `baseUrl` or `fetch` (for example, serving SVGs from R2 or Cache API), or pass `emoji: false` to disable remote fetches:

```ts
import { createImage, createTwemojiLoader } from '@joyful.tools/edge-image';

import type { EdgeImageFont } from '@joyful.tools/edge-image';

export async function renderWithSelfHostedEmoji(fonts: readonly EdgeImageFont[]): Promise<string> {
  const image = await createImage({
    element: '<div style="display:flex;">Ship it 🚀</div>',
    width: 600,
    height: 300,
    fonts,
    emoji: createTwemojiLoader({ baseUrl: 'https://assets.example.com/twemoji/svg' }),
  });

  return image.svg;
}
```

## Custom WASM Initialization (`@joyful.tools/edge-image/core`)

Use `@joyful.tools/edge-image/core` to wire custom WASM loading in browsers, Deno, or specialized edge environments:

```ts
import { createImageRenderer } from '@joyful.tools/edge-image/core';

import type { EdgeImageRuntime } from '@joyful.tools/edge-image/core';

export function createCustomRenderer(runtime: EdgeImageRuntime) {
  return createImageRenderer(runtime);
}
```
