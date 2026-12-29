# AGENTS.md

Operational guide for working on `@joyful.tools/edge-image`.

## Where to Look

| Area                                            | Path                                                 |
| :---------------------------------------------- | :--------------------------------------------------- |
| Node.js entrypoint                              | `src/index.node.ts`                                  |
| Cloudflare Workers / edge entrypoint            | `src/index.edge.ts`                                  |
| Runtime-agnostic core renderer                  | `src/core.ts`                                        |
| Public API manifest                             | `public-api.ts`                                      |
| Emoji code point & Twemoji loader               | `src/emoji.ts`                                       |
| Public types                                    | `src/types.ts`                                       |
| Zero-dependency base64 encoder                  | `src/base64.ts`                                      |
| Unit & rendering tests                          | `src/edge-image.test.ts`                             |
| Toolchain config (pack, lint, fmt, test, hooks) | `vite.config.ts`                                     |
| Docs & package verification                     | `scripts/check-docs.ts`, `scripts/verify-package.ts` |

## Non-Negotiable Conventions

- Keep `src/index.node.ts` and `src/index.edge.ts` exporting the exact same API surface (verified by `scripts/check-docs.ts`).
- Keep `.wasm` imports external in `dist/index.edge.js` so `workerd` / Cloudflare Workers bundlers compile them natively without bloating the npm tarball.
- Always free `Resvg` and `RenderedImage` instances inside `finally` blocks after copying bytes into JS `Uint8Array<ArrayBuffer>`.
- Never use `as` type assertions, `any`, `null`, `@ts-ignore`, `@ts-expect-error`, `Array.prototype.reduce`, or `forEach`.
- Import test helpers from `'vite-plus/test'` and config helpers from `'vite-plus'`.

## Commands

```bash
vp run check          # Full gate: docs:check, vp check, knip, test:coverage, build + verify
vp run test           # Run unit and PNG rendering tests
vp run typecheck      # Docs check and TypeScript check
vp run lint           # Format check and Oxlint
vp run format         # Format and autofix
vp run build          # Typecheck, vp pack, and tarball verification
vp run knip           # Unused files and dependencies check
```

## Changesets

- Always create changesets with `vp exec changeset`; never hand-craft `.changeset/` files.
- Leave versioning and publishing to `.github/workflows/release.yml`.

## Definition of Done

A previous passing run is never evidence for a later edit. Before finishing, run `vp run check` and confirm zero errors.
