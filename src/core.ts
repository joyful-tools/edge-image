import { Resvg } from '@resvg/resvg-wasm';
import { html as toSatoriNode } from 'satori-html';
import satori from 'satori/standalone';

import { createTwemojiLoader, getEmojiCodePoint } from './emoji.ts';

import type {
	EdgeImageDetails,
	EdgeImageFont,
	EdgeImageRenderOptions,
	EdgeImageResult,
	EdgeImageRuntime,
	RenderedImageResult,
} from './types.ts';
import type { Font } from 'satori/standalone';

export { createTwemojiLoader, getEmojiCodePoint };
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

const defaultTwemojiLoader = createTwemojiLoader();

export function createOnceInitializer(initialize: () => Promise<void>): () => Promise<void> {
	let pending: Promise<void> | undefined;
	return () => {
		if (pending === undefined) {
			pending = initialize().catch((error: unknown) => {
				pending = undefined;
				throw error;
			});
		}
		return pending;
	};
}

export async function renderEdgeImage(details: EdgeImageDetails, runtime: EdgeImageRuntime): Promise<EdgeImageResult> {
	if (!Number.isFinite(details.width) || details.width <= 0 || !Number.isFinite(details.height) || details.height <= 0) {
		throw new RangeError('Image width and height must be positive finite numbers');
	}

	await runtime.ensureSatori();

	const element = toSatoriNode(details.element);
	const satoriFonts = details.fonts.map(toSatoriFont);
	const emojiLoader = details.emoji === undefined ? defaultTwemojiLoader : details.emoji;

	const svg = await satori(element, {
		width: details.width,
		height: details.height,
		fonts: satoriFonts,
		embedFont: details.embedFont ?? false,
		debug: details.debug,
		async loadAdditionalAsset(languageCode: string, segment: string) {
			if (details.loadAdditionalAsset !== undefined) {
				const customResult = await details.loadAdditionalAsset(languageCode, segment);
				if (typeof customResult === 'string') {
					return customResult;
				}
				return customResult.map(toSatoriFont);
			}
			if (languageCode === 'emoji' && emojiLoader !== false) {
				return (await emojiLoader(segment)) ?? '';
			}
			return '';
		},
	});

	const render = async (renderOptions?: EdgeImageRenderOptions): Promise<RenderedImageResult> => {
		await runtime.ensureResvg();

		const fontBuffers = details.fonts.map((font) => toUint8Array(font.data));
		const resvg = new Resvg(svg, {
			fitTo: renderOptions?.fitTo ?? {
				mode: 'width',
				value: details.width,
			},
			background: renderOptions?.background,
			font: {
				fontBuffers,
			},
		});

		try {
			const renderedImage = resvg.render();
			try {
				const width = renderedImage.width;
				const height = renderedImage.height;
				const pixels = copyToArrayBufferBytes(renderedImage.pixels);
				const png = copyToArrayBufferBytes(renderedImage.asPng());
				return {
					width,
					height,
					pixels,
					png,
					asPng: () => png,
				};
			} finally {
				renderedImage.free();
			}
		} finally {
			resvg.free();
		}
	};

	const toPng = async (renderOptions?: EdgeImageRenderOptions): Promise<Uint8Array<ArrayBuffer>> => {
		const rendered = await render(renderOptions);
		return rendered.png;
	};

	return {
		svg,
		render,
		toPng,
	};
}

export function createImageRenderer(runtime: EdgeImageRuntime): (details: EdgeImageDetails) => Promise<EdgeImageResult> {
	return (details: EdgeImageDetails) => renderEdgeImage(details, runtime);
}

function toSatoriFont(font: EdgeImageFont): Font {
	return {
		name: font.name,
		data: toArrayBuffer(font.data),
		weight: font.weight,
		style: font.style,
		lang: font.lang,
	};
}

function toArrayBuffer(data: ArrayBuffer | Uint8Array): ArrayBuffer {
	if (data instanceof ArrayBuffer) {
		return data;
	}
	const copy = new ArrayBuffer(data.byteLength);
	new Uint8Array(copy).set(data);
	return copy;
}

function toUint8Array(data: ArrayBuffer | Uint8Array): Uint8Array<ArrayBuffer> {
	if (data instanceof ArrayBuffer) {
		return new Uint8Array(data);
	}
	return copyToArrayBufferBytes(data);
}

function copyToArrayBufferBytes(source: Uint8Array): Uint8Array<ArrayBuffer> {
	const buffer = new ArrayBuffer(source.byteLength);
	const copy = new Uint8Array(buffer);
	copy.set(source);
	return copy;
}
