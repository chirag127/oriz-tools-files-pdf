# oriz-pdf

## Commands

Run in `site`; commands come from `site/package.json`.

- Install: `pnpm install`.
- dev: `pnpm run dev`.
- build: `pnpm run build`.
- typecheck: `pnpm run typecheck`.
- check: `pnpm run check`.
- lint: `pnpm run lint`.
- test: `pnpm run test`.
- check:budget: `pnpm run check:budget`.
- preview: `pnpm run preview`.

## Ownership

- This scope is `subs/oriz-tools/subs/oriz-tools-files-pdf` inside the ORIZ family.
- Repository knowledge: [okf/index.md](./okf/index.md).
- Family instructions: [oriz-site AGENTS.md](../../../../AGENTS.md).
- Workspace standards: [C:/ws/AGENTS.md](../../../../../../../../AGENTS.md).
- Parent bundle: [okf/index.md](../../okf/index.md).
- Put implementation details and review lessons in the owning repository bundle. Work in the child first, then update parent Git pointers bottom-up.

## Rules

- Process documents on the device. Load PDF, OCR, and WASM engines only when needed.
- Use packaged local engine assets rather than adding a CDN. Preserve metadata and orientation when promised by the tool.
- Keep the tool registry and page copy as the single source for navigation and metadata.
- Keep credentials out of tracked files. Preserve existing child work. Do not create CLAUDE.md or log.md.
