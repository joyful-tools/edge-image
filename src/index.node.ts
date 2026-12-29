import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

import { initWasm as initResvgWasm } from '@resvg/resvg-wasm';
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

const nodeRequire = createRequire(import.meta.url);

async function compilePackageWasm(specifier: string): Promise<WebAssembly.Module> {
	const wasmPath = nodeRequire.resolve(specifier);
	const bytes = await readFile(wasmPath);
	const buffer = new ArrayBuffer(bytes.byteLength);
	new Uint8Array(buffer).set(bytes);
	return WebAssembly.compile(buffer);
}

const ensureSatori = createOnceInitializer(async () => {
	const layoutWasm = await compilePackageWasm('satori/layout.wasm');
	await initSatoriWasm(layoutWasm);
});

const ensureResvg = createOnceInitializer(async () => {
	const resvgWasm = await compilePackageWasm('@resvg/resvg-wasm/index_bg.wasm');
	await initResvgWasm(resvgWasm);
});

export const createImage = createImageRenderer({
	ensureSatori,
	ensureResvg,
});
