export const publicRuntimeExports = [
	'createImage',
	'createImageRenderer',
	'createTwemojiLoader',
	'getEmojiCodePoint',
	'renderEdgeImage',
] as const;

export const publicCoreRuntimeExports = ['createImageRenderer', 'createTwemojiLoader', 'getEmojiCodePoint', 'renderEdgeImage'] as const;

export const publicTypeExports = [
	'EdgeImageDetails',
	'EdgeImageFitTo',
	'EdgeImageFont',
	'EdgeImageFontStyle',
	'EdgeImageFontWeight',
	'EdgeImageRenderOptions',
	'EdgeImageResult',
	'EdgeImageRuntime',
	'EmojiLoader',
	'RenderedImageResult',
	'TwemojiLoaderOptions',
] as const;
