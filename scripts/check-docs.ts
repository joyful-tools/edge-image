import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

import ts from 'typescript';

import { publicCoreRuntimeExports, publicRuntimeExports, publicTypeExports } from '../public-api.ts';

const packageRoot = path.resolve(import.meta.dirname, '..');
const packageName = '@joyful.tools/edge-image';

function collectExports(relativeFilePath: string): Set<string> {
	const filePath = path.join(packageRoot, relativeFilePath);
	const sourceText = readFileSync(filePath, 'utf8');
	const sourceFile = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.ES2024, true);
	const exportedNames = new Set<string>();

	for (const statement of sourceFile.statements) {
		if (ts.isExportDeclaration(statement) && statement.exportClause && ts.isNamedExports(statement.exportClause)) {
			for (const element of statement.exportClause.elements) {
				exportedNames.add(element.name.text);
			}
		}
		if (
			(ts.isFunctionDeclaration(statement) || ts.isClassDeclaration(statement)) &&
			statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword) &&
			statement.name
		) {
			exportedNames.add(statement.name.text);
		}
		if (ts.isVariableStatement(statement) && statement.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword)) {
			for (const declaration of statement.declarationList.declarations) {
				if (ts.isIdentifier(declaration.name)) {
					exportedNames.add(declaration.name.text);
				}
			}
		}
	}

	return exportedNames;
}

function verifyPublicApiManifest(): void {
	const declaredRootExports = new Set<string>([...publicRuntimeExports, ...publicTypeExports]);
	const declaredCoreExports = new Set<string>([...publicCoreRuntimeExports, ...publicTypeExports]);

	for (const entryPath of ['src/index.node.ts', 'src/index.edge.ts']) {
		const actual = collectExports(entryPath);
		for (const declared of declaredRootExports) {
			if (!actual.has(declared)) {
				throw new Error(`public-api.ts declares export "${declared}" missing from ${entryPath}`);
			}
		}
		for (const symbol of actual) {
			if (!declaredRootExports.has(symbol)) {
				throw new Error(`${entryPath} exports "${symbol}" missing from public-api.ts`);
			}
		}
	}

	const coreActual = collectExports('src/core.ts');
	for (const declared of declaredCoreExports) {
		if (!coreActual.has(declared)) {
			throw new Error(`public-api.ts declares core export "${declared}" missing from src/core.ts`);
		}
	}
}

function extractTsCodeBlocks(markdown: string): string[] {
	const blocks: string[] = [];
	const fencePattern = /```ts\n([\s\S]*?)```/gu;
	for (const match of markdown.matchAll(fencePattern)) {
		const content = match[1];
		if (content !== undefined) {
			blocks.push(content);
		}
	}
	return blocks;
}

function typecheckMarkdownSnippets(relativePaths: readonly string[]): void {
	const tempDirectory = mkdtempSync(path.join(tmpdir(), 'joyful-docs-check-'));
	try {
		const snippetFiles: string[] = [];
		let snippetIndex = 0;

		for (const relativePath of relativePaths) {
			const markdown = readFileSync(path.join(packageRoot, relativePath), 'utf8');
			for (const block of extractTsCodeBlocks(markdown)) {
				snippetIndex += 1;
				const rewritten = block
					.replaceAll(`'${packageName}/core'`, `'${path.join(packageRoot, 'src/core.ts')}'`)
					.replaceAll(`'${packageName}'`, `'${path.join(packageRoot, 'src/index.node.ts')}'`);
				const snippetPath = path.join(tempDirectory, `snippet-${snippetIndex}.ts`);
				writeFileSync(snippetPath, `${rewritten}\nexport {};\n`);
				snippetFiles.push(snippetPath);
			}
		}

		if (snippetFiles.length === 0) {
			throw new Error('Expected at least one TypeScript code snippet in documentation');
		}

		const program = ts.createProgram(snippetFiles, {
			target: ts.ScriptTarget.ES2024,
			module: ts.ModuleKind.ESNext,
			moduleResolution: ts.ModuleResolutionKind.Bundler,
			strict: true,
			noEmit: true,
			skipLibCheck: true,
			allowImportingTsExtensions: true,
			lib: ['lib.es2024.d.ts', 'lib.dom.d.ts'],
		});

		const diagnostics = ts.getPreEmitDiagnostics(program);
		if (diagnostics.length > 0) {
			const formatted = diagnostics.map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')).join('\n');
			throw new Error(`Documentation TypeScript snippet check failed:\n${formatted}`);
		}
	} finally {
		rmSync(tempDirectory, { recursive: true, force: true });
	}
}

verifyPublicApiManifest();
typecheckMarkdownSnippets(['README.md', 'USAGE.md']);
