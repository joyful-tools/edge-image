import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { publicCoreRuntimeExports, publicRuntimeExports } from '../public-api.ts';

const packageRoot = path.resolve(import.meta.dirname, '..');
const distDirectory = path.join(packageRoot, 'dist');

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && Boolean(value);
}

async function verifyPackage(): Promise<void> {
	const requiredArtifacts = ['index.node.js', 'index.node.d.ts', 'index.edge.js', 'index.edge.d.ts', 'core.js', 'core.d.ts'];

	for (const filename of requiredArtifacts) {
		const outputPath = path.join(distDirectory, filename);
		if (!existsSync(outputPath)) {
			throw new Error(`Missing built artifact: ${outputPath}`);
		}
	}

	const nodeModule: unknown = await import(pathToFileURL(path.join(distDirectory, 'index.node.js')).href);
	const coreModule: unknown = await import(pathToFileURL(path.join(distDirectory, 'core.js')).href);

	if (!isRecord(nodeModule) || !isRecord(coreModule)) {
		throw new Error('Built module did not resolve to an export object');
	}

	for (const exportName of publicRuntimeExports) {
		if (!(exportName in nodeModule)) {
			throw new Error(`Missing Node ESM export: ${exportName}`);
		}
	}

	for (const exportName of publicCoreRuntimeExports) {
		if (!(exportName in coreModule)) {
			throw new Error(`Missing core ESM export: ${exportName}`);
		}
	}

	// Verify edge entry preserves external .wasm imports for workerd/bundler resolution.
	const edgeSource = readFileSync(path.join(distDirectory, 'index.edge.js'), 'utf8');
	if (!edgeSource.includes('satori/layout.wasm') || !edgeSource.includes('@resvg/resvg-wasm/index_bg.wasm')) {
		throw new Error('Edge build must preserve external .wasm imports for Cloudflare Workers');
	}

	const tempDirectory = mkdtempSync(path.join(tmpdir(), 'joyful-edge-image-verify-'));
	try {
		const archivePath = path.join(tempDirectory, 'package.tgz');
		execFileSync('pnpm', ['pack', '--out', archivePath], { cwd: packageRoot, stdio: 'pipe' });

		const unpackedDirectory = path.join(tempDirectory, 'unpacked');
		mkdirSync(unpackedDirectory, { recursive: true });
		execFileSync('tar', ['-xzf', archivePath, '--strip-components=1', '-C', unpackedDirectory], { stdio: 'pipe' });

		const requiredPackFiles = [
			'package.json',
			'README.md',
			'USAGE.md',
			'LICENSE',
			'dist/index.node.js',
			'dist/index.node.d.ts',
			'dist/index.edge.js',
			'dist/index.edge.d.ts',
			'dist/core.js',
			'dist/core.d.ts',
		];
		for (const file of requiredPackFiles) {
			if (!existsSync(path.join(unpackedDirectory, file))) {
				throw new Error(`Published tarball is missing required file: ${file}`);
			}
		}

		const packedJson: unknown = JSON.parse(readFileSync(path.join(unpackedDirectory, 'package.json'), 'utf8'));
		if (!isRecord(packedJson) || packedJson.name !== '@joyful.tools/edge-image') {
			throw new Error('Unexpected package name in packed tarball');
		}
	} finally {
		rmSync(tempDirectory, { recursive: true, force: true });
	}
}

await verifyPackage();
