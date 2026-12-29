export type EdgeImageFontWeight = 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
export type EdgeImageFontStyle = 'normal' | 'italic';

export interface EdgeImageFont {
	readonly name: string;
	readonly data: ArrayBuffer | Uint8Array;
	readonly weight?: EdgeImageFontWeight;
	readonly style?: EdgeImageFontStyle;
	readonly lang?: string;
}

export type EmojiLoader = (segment: string) => Promise<string | undefined>;

export interface TwemojiLoaderOptions {
	readonly baseUrl?: string;
	readonly fetch?: typeof globalThis.fetch;
}

export type EdgeImageFitTo =
	| { readonly mode: 'original' }
	| { readonly mode: 'width'; readonly value: number }
	| { readonly mode: 'height'; readonly value: number }
	| { readonly mode: 'zoom'; readonly value: number };

export interface EdgeImageRenderOptions {
	readonly fitTo?: EdgeImageFitTo;
	readonly background?: string;
}

export interface EdgeImageDetails {
	/** HTML markup string rendered by Satori via `satori-html`. */
	readonly element: string;
	readonly width: number;
	readonly height: number;
	readonly fonts: readonly EdgeImageFont[];
	/** Whether Satori embeds font glyph paths in the SVG (defaults to `false`). */
	readonly embedFont?: boolean;
	readonly debug?: boolean;
	/**
	 * Emoji loader invoked for `emoji` segments.
	 * Pass `false` to disable remote emoji fetching, or supply a custom loader.
	 */
	readonly emoji?: EmojiLoader | false;
	/** Optional custom Satori asset loader for non-emoji languages or overrides. */
	readonly loadAdditionalAsset?: (languageCode: string, segment: string) => Promise<string | readonly EdgeImageFont[]>;
}

export interface RenderedImageResult {
	readonly width: number;
	readonly height: number;
	readonly pixels: Uint8Array<ArrayBuffer>;
	readonly png: Uint8Array<ArrayBuffer>;
	readonly asPng: () => Uint8Array<ArrayBuffer>;
}

export interface EdgeImageResult {
	readonly svg: string;
	readonly render: (options?: EdgeImageRenderOptions) => Promise<RenderedImageResult>;
	readonly toPng: (options?: EdgeImageRenderOptions) => Promise<Uint8Array<ArrayBuffer>>;
}

export interface EdgeImageRuntime {
	readonly ensureSatori: () => Promise<void>;
	readonly ensureResvg: () => Promise<void>;
}
