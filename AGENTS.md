# AGENTS.md — Markdusk

The build/test/release contract for this repo. Keep every command copy-pasteable and current.
Taste rules for every flywheel product: `flywheel/docs/standards/taste.md`. Who it is for:
`docs/PERSONAS.md`; what is next: `docs/roadmap.md`;
real cases every sweep and release checks: `FOUNDER-CASES.md`.

> One-liner: A Mac-native markdown editor. Tauri shell, Rust core, Svelte UI, CodeMirror 6.
> Stack: Rust workspace (`crates/`) + Svelte/Vite (`src/`) + Tauri, pnpm · Portfolio record: `flywheel/data/products/markdusk.json`

## Build
```bash
pnpm install --frozen-lockfile
pnpm tauri build    # bundle in target/release/bundle/macos/Markdusk.app
```

## Test (TDD required; persona-journey test per primary journey)
```bash
cargo fmt -- --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
pnpm exec svelte-check
pnpm test
pnpm test:persona
```
CI (`.github/workflows/ci.yml`, macos-14) runs fmt, clippy, cargo test, svelte-check, pnpm test
and a quick bench.

## Run / verify a change in the real app
```bash
pnpm tauri dev
```
Open a real `.md` file and walk the journeys in `docs/PERSONAS.md` that the change touches.

## Release
Signed and notarized DMG on a GitHub Release (`.github/workflows/release.yml`,
`scripts/release.sh`).

## Done means
Green CI · walked in the real app · README updated if a feature or shortcut changed.
