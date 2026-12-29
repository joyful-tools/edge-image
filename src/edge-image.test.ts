import { describe, expect, test, vi } from 'vite-plus/test';

import { createImage, createTwemojiLoader, getEmojiCodePoint } from './index.node.ts';

const PNG_MAGIC_BYTES = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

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

	test('createTwemojiLoader returns undefined on non-OK HTTP responses', async () => {
		const mockFetch = vi.fn<typeof globalThis.fetch>(async () => new Response('not found', { status: 404 }));
		const loader = createTwemojiLoader({ fetch: mockFetch });

		await expect(loader('🚀')).resolves.toBeUndefined();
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
