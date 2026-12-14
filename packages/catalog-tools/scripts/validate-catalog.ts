/**
 * Checks every catalog file against its JSON Schema, then checks that the files agree with
 * each other (rooms, channels and ids). CI runs this; it exits with code 1 on any problem.
 *
 *   pnpm validate-catalog            # checks ./catalog
 *   pnpm validate-catalog some/dir   # checks another folder
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { checkCatalogLinks, type LoadedCatalog } from '../src/catalog-checks';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(process.argv[2] ?? path.join(here, '../../../catalog'));

const ajv = new Ajv2020({ allErrors: true, strict: true });
addFormats(ajv);
const schema = (name: string) => JSON.parse(fs.readFileSync(path.join(root, 'schema', name), 'utf8'));
const validators = {
  rooms: ajv.compile(schema('rooms.schema.json')),
  channel: ajv.compile(schema('channel.schema.json')),
  videos: ajv.compile(schema('videos.schema.json')),
};

const problems: string[] = [];
const rel = (f: string) => path.relative(process.cwd(), f);

function read(file: string): unknown {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (e) {
    problems.push(`${rel(file)}: not valid JSON (${(e as Error).message})`);
    return undefined;
  }
}

function check(kind: keyof typeof validators, file: string): unknown {
  const data = read(file);
  if (data === undefined) return undefined;
  const validate = validators[kind];
  if (!validate(data)) {
    for (const err of validate.errors ?? []) {
      problems.push(
        `${rel(file)}: ${err.instancePath || '(top)'} ${err.message}${err.params && 'allowedValues' in err.params ? ` (${(err.params.allowedValues as string[]).join(', ')})` : ''}`,
      );
    }
    return undefined;
  }
  return data;
}

const jsonFiles = (dir: string) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir)
        .filter((f) => f.endsWith('.json'))
        .sort()
        .map((f) => path.join(dir, f))
    : [];

const rooms = check('rooms', path.join(root, 'rooms.json')) as LoadedCatalog['rooms'];

/** Loads one set of channels and room video files. The real catalog and the samples are checked apart. */
function loadSet(dir: string): LoadedCatalog {
  const set: LoadedCatalog = { rooms, channels: [], videoFiles: [] };
  for (const f of jsonFiles(path.join(dir, 'channels'))) {
    const c = check('channel', f);
    if (c) set.channels.push({ file: rel(f), data: c as LoadedCatalog['channels'][number]['data'] });
  }
  for (const f of jsonFiles(path.join(dir, 'videos'))) {
    const v = check('videos', f);
    if (v)
      set.videoFiles.push({
        file: rel(f),
        name: path.basename(f, '.json'),
        data: v as LoadedCatalog['videoFiles'][number]['data'],
      });
  }
  problems.push(...checkCatalogLinks(set));
  return set;
}

const real = loadSet(root);
const samples = loadSet(path.join(root, 'samples'));
for (const { file, data } of real.channels)
  if (data.sample) problems.push(`${file}: sample channels belong in catalog/samples/channels`);
for (const { file, data } of real.videoFiles) {
  for (const v of data.videos)
    if (v.sample) problems.push(`${file}: ${v.id} is a sample; samples belong in catalog/samples/videos`);
}
for (const { file, data } of samples.channels)
  if (!data.sample) problems.push(`${file}: only sample channels go in catalog/samples`);
for (const { file, data } of samples.videoFiles) {
  for (const v of data.videos)
    if (!v.sample) problems.push(`${file}: ${v.id} is not a sample; real videos go in catalog/videos`);
}

const count = (set: LoadedCatalog) => set.videoFiles.reduce((a, f) => a + f.data.videos.length, 0);
const approved = real.videoFiles.reduce((a, f) => a + f.data.videos.filter((v) => v.decision === 'approved').length, 0);

if (problems.length) {
  console.error(`Catalog has ${problems.length} problem(s):\n`);
  for (const p of problems) console.error(`  ✗ ${p}`);
  process.exit(1);
}
console.log(
  `Catalog OK: ${rooms?.rooms.length ?? 0} rooms, ${real.channels.length} channels, ${count(real)} videos (${approved} approved). ` +
    `Samples for tests: ${count(samples)} videos.`,
);
