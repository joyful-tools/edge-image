import { encodeBase64 } from './base64.ts';

import type { EmojiLoader, TwemojiLoaderOptions } from './types.ts';

const ZERO_WIDTH_JOINER = '\u200D';
const VARIATION_SELECTOR_PATTERN = /\uFE0E|\uFE0F/gu;
const DEFAULT_TWEMOJI_BASE_URL = 'https://cdn.jsdelivr.net/gh/twitter/twemoji@14.0.2/assets/svg';

/**
 * Converts a Unicode emoji grapheme cluster into a hyphenated lowercase hex code point sequence
 * compatible with Twemoji SVG filenames.
 */
export function getEmojiCodePoint(segment: string): string {
	// Twemoji omits U+FE0E/U+FE0F variation selectors except when part of a ZWJ sequence.
	const normalized = segment.includes(ZERO_WIDTH_JOINER) ? segment : segment.replace(VARIATION_SELECTOR_PATTERN, '');
	const codePoints: string[] = [];
	for (const character of normalized) {
		const codePoint = character.codePointAt(0);
		if (codePoint !== undefined) {
			codePoints.push(codePoint.toString(16));
		}
	}
	return codePoints.join('-');
}

/**
 * Creates an emoji asset loader backed by Twemoji SVG assets.
 */
export function createTwemojiLoader(options?: TwemojiLoaderOptions): EmojiLoader {
	const baseUrl = (options?.baseUrl ?? DEFAULT_TWEMOJI_BASE_URL).replace(/\/+$/u, '');
	const fetchImplementation = options?.fetch ?? globalThis.fetch;

	return async (segment: string): Promise<string | undefined> => {
		const code = getEmojiCodePoint(segment);
		if (code.length === 0) {
			return undefined;
		}

		const response = await fetchImplementation(`${baseUrl}/${code.toLowerCase()}.svg`);
		if (!response.ok) {
			return undefined;
		}

		const bytes = new Uint8Array(await response.arrayBuffer());
		return `data:image/svg+xml;base64,${encodeBase64(bytes)}`;
	};
}
