# Recorded voice lines

The fixed lines kids hear (like "Pick a room") should be recorded with a real human voice.
Until they are, the app uses the device's built-in speech voice as a stand-in.

To add a recording:

1. Find the line's id in `apps/web/src/lines.ts` (for example `home.title`).
2. Save the recording here as `<id>.mp3` (for example `home.title.mp3`). Keep it short and calm.
3. Add the id to `RECORDED` in `apps/web/src/lines.ts`.

Lines that change (video titles and summaries) always use synthetic speech.
