# Review pipeline (Milestone 3)

Not built yet. This folder will hold the daily ingest and AI pre-screen scripts described in the
design doc. For now, videos are added one at a time with the add-a-video tool
(`pnpm add-video`, in `packages/shared/scripts/add-video.ts`); see `docs/adding-a-video.md`.
Its checks live in `packages/shared/src/youtube-check.ts` so the pipeline can reuse them.
