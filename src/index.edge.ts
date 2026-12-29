import { initWasm as initResvgWasm } from '@resvg/resvg-wasm';
import resvgWasm from '@resvg/resvg-wasm/index_bg.wasm';
import layoutWasm from 'satori/layout.wasm';
import { init as initSatoriWasm } from 'satori/standalone';

import { createImageRenderer, createOnceInitializer, createTwemojiLoader, getEmojiCodePoint, renderEdgeImage } from './core.ts';

export { createImageRenderer, createTwemojiLoader, getEmojiCodePoint, renderEdgeImage };
export type {
	EdgeImageDetails,
	EdgeImageFitTo,
	EdgeImageFont,
	EdgeImageFontStyle,
	EdgeImageFontWeight,
	EdgeImageRenderOptions,
	EdgeImageResult,
	EdgeImageRuntime,
	EmojiLoader,
	RenderedImageResult,
	TwemojiLoaderOptions,
} from './types.ts';

const ensureSatori = createOnceInitializer(async () => {
	await initSatoriWasm(layoutWasm);
});

const ensureResvg = createOnceInitializer(async () => {
	await initResvgWasm(resvgWasm);
});

export const createImage = createImageRenderer({
	ensureSatori,
	ensureResvg,
});
