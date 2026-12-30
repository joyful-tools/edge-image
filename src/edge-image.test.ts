import { readFile } from 'node:fs/promises';
import path from 'node:path';

import { describe, expect, test, vi } from 'vite-plus/test';

import { createOnceInitializer } from './core.ts';
import { createImage, createTwemojiLoader, getEmojiCodePoint } from './index.node.ts';

const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const TEST_FONT_PATH = path.resolve(import.meta.dirname, '../test/fixtures/loma.otf');

async function loadTestFontBytes(): Promise<Uint8Array<ArrayBuffer>> {
	const raw = await readFile(TEST_FONT_PATH);
	const buffer = new ArrayBuffer(raw.byteLength);
	const bytes = new Uint8Array(buffer);
	bytes.set(raw);
	return bytes;
}

describe('emoji helpers', () => {
	test('getEmojiCodePoint strips non-ZWJ variation selectors and preserves ZWJ sequences', () => {
		expect(getEmojiCodePoint('❤️')).toBe('2764');
		expect(getEmojiCodePoint('🚀')).toBe('1f680');
		expect(getEmojiCodePoint('👨‍💻')).toBe('1f468-200d-1f4bb');
	});

	test('createTwemojiLoader fetches SVG and returns a base64 data URI', async () => {
		const svgMarkup = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"></svg>';
		const mockFetch = vi.fn<typeof globalThis.fetch>(async () => new Response(svgMarkup, { status: 200 }));
		const loader = createTwemojiLoader({ baseUrl: 'https://assets.example.com/twemoji/', fetch: mockFetch });

		const dataUri = await loader('🚀');
		expect(mockFetch).toHaveBeenCalledWith('https://assets.example.com/twemoji/1f680.svg');
		expect(dataUri?.startsWith('data:image/svg+xml;base64,')).toBe(true);
	});

	test('createTwemojiLoader returns undefined on non-OK HTTP responses or empty input', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>(async () => new Response('not found', { status: 404 }));
		const loader = createTwemojiLoader({ fetch: mockFetch });

		await expect(loader('🚀')).resolves.toBeUndefined();
		await expect(loader('')).resolves.toBeUndefined();
	});
});

describe('createOnceInitializer', () => {
	test('runs initializer once on success and retries after a transient failure', async () => {
		let attempts = 0;
		const ensure = createOnceInitializer(async () => {
			attempts += 1;
			if (attempts === 1) {
				throw new Error('transient failure');
			}
		});

		await expect(ensure()).rejects.toThrowError('transient failure');
		await ensure();
		await ensure();
		expect(attempts).toBe(2);
	});
});

describe('createImage (Node runtime)', () => {
	test('renders HTML markup to SVG and PNG with exact dimensions', async () => {
		const image = await createImage({
			element: '<div style="display:flex;width:100%;height:100%;background:#111827;border-radius:16px;"></div>',
			width: 120,
			height: 60,
			fonts: [],
			emoji: false,
		});

		expect(image.svg).toContain('<svg');
		expect(image.svg).toContain('width="120"');
		expect(image.svg).toContain('height="60"');

		const rendered = await image.render();
		expect(rendered.width).toBe(120);
		expect(rendered.height).toBe(60);
		expect(rendered.pixels.byteLength).toBe(120 * 60 * 4);
		expect([...rendered.png.subarray(0, 8)]).toEqual(PNG_MAGIC_BYTES);
		expect(rendered.asPng()).toBe(rendered.png);

		const directPng = await image.toPng({ fitTo: { mode: 'width', value: 240 } });
		expect([...directPng.subarray(0, 8)]).toEqual(PNG_MAGIC_BYTES);
		expect(directPng.byteLength).toBeGreaterThan(0);
	});

	test('renders text with real font buffers (both Uint8Array and ArrayBuffer)', async () => {
		const fontBytes = await loadTestFontBytes();
		const fontArrayBuffer = fontBytes.buffer.slice(0);

		const image = await createImage({
			element:
				'<div style="display:flex;width:100%;height:100%;align-items:center;justify-content:center;background:#0f172a;color:#f8fafc;font-family:Loma;font-size:28px;">Hello Edge</div>',
			width: 320,
			height: 120,
			fonts: [
				{ name: 'Loma', data: fontBytes, weight: 400, style: 'normal' },
				{ name: 'LomaAlt', data: fontArrayBuffer, weight: 700, style: 'normal' },
			],
			emoji: false,
		});

		expect(image.svg).toContain('<svg');
		const rendered = await image.render({ background: '#0f172a' });
		expect(rendered.width).toBe(320);
		expect(rendered.height).toBe(120);
		expect([...rendered.png.subarray(0, 8)]).toEqual(PNG_MAGIC_BYTES);
	});

	test('invokes custom emoji loader and loadAdditionalAsset callback during Satori layout', async () => {
		const fontBytes = await loadTestFontBytes();
		const emojiSvg = 'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAxIDEiPjwvc3ZnPg==';
		const customEmojiLoader = vi.fn(async () => emojiSvg);

		const withEmoji = await createImage({
			element: '<div style="display:flex;font-family:Loma;font-size:24px;">Ship 🚀</div>',
			width: 200,
			height: 80,
			fonts: [{ name: 'Loma', data: fontBytes }],
			emoji: customEmojiLoader,
		});
		expect(customEmojiLoader).toHaveBeenCalledWith('🚀');
		expect(withEmoji.svg).toContain('<image');

		const customAssetLoader = vi.fn(async (languageCode: string) => {
			if (languageCode === 'emoji') {
				return emojiSvg;
			}
			return [{ name: 'LomaFallback', data: fontBytes }];
		});
		const withCustomAsset = await createImage({
			element: '<div style="display:flex;font-family:Loma;font-size:24px;">Go 🚀</div>',
			width: 200,
			height: 80,
			fonts: [{ name: 'Loma', data: fontBytes }],
			loadAdditionalAsset: customAssetLoader,
		});
		expect(customAssetLoader).toHaveBeenCalledWith('emoji', '🚀');
		expect(withCustomAsset.svg).toContain('<image');
	});

	test('rejects invalid non-positive dimensions', async () => {
		await expect(
			createImage({
				element: '<div style="display:flex"></div>',
				width: 0,
				height: 100,
				fonts: [],
				emoji: false,
			}),
		).rejects.toThrowError(RangeError);
	});
});
