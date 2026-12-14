// The catalog's shape is written twice: as JSON Schemas in catalog/schema/ (which `pnpm
// validate-catalog` checks the files against) and as TypeScript types in types.ts (which the app and
// the tools use). This test keeps the two in step. Add, remove or rename a catalog field, make one
// optional, or change an enum's values, and you must do it on both sides or this fails.
//
// It works in two halves. The tables below list every field and every enum value. Each table is
// typed from types.ts, so the type check (`pnpm lint`, part of `pnpm check`) fails if a table
// doesn't match the types. The tests below then compare the same tables with the schemas. Lengths, patterns and other limits are
// only in the schemas; TypeScript can't express them.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Channel, Room, RoomsFile, SponsorSegment, VideoEntry, VideoPart, VideosFile } from './types';

/** Every key of T, each marked required or optional. A missing, extra or wrongly marked key is a type error. */
type Fields<T> = { [K in keyof T]-?: Partial<Pick<T, K>> extends Pick<T, K> ? 'optional' : 'required' };
/** Every value of a string union, once. A missing or extra value is a type error. */
type Values<U extends string> = Record<U, true>;

type Game = RoomsFile['games'][number];

/** Each object in the schemas, by file and JSON pointer, with the fields its TypeScript type has. */
const OBJECTS: Record<string, Record<string, Record<string, 'required' | 'optional'>>> = {
  'rooms.schema.json': {
    '': { rooms: 'required', games: 'required' } satisfies Fields<RoomsFile>,
    '/properties/rooms/items': {
      id: 'required',
      name: 'required',
      blurb: 'required',
      challenges: 'required',
      ageBands: 'required',
      onByDefault: 'required',
      minItemsToShow: 'optional',
      icon: 'required',
      gamesRoom: 'optional',
      followAlong: 'optional',
    } satisfies Fields<Room>,
    '/properties/rooms/items/properties/icon': { path: 'required', tint: 'required' } satisfies Fields<Room['icon']>,
    '/properties/games/items': { id: 'required', name: 'required', defaultOn: 'required' } satisfies Fields<Game>,
  },
  'channel.schema.json': {
    '': {
      id: 'required',
      source: 'required',
      name: 'required',
      rooms: 'required',
      age_band: 'required',
      trust_tier: 'required',
      review_notes: 'required',
      last_reviewed: 'required',
      sample: 'optional',
    } satisfies Fields<Channel>,
  },
  'videos.schema.json': {
    '': { room: 'required', videos: 'required' } satisfies Fields<VideosFile>,
    '/$defs/video': {
      id: 'required',
      type: 'required',
      source: 'required',
      channel: 'required',
      title: 'required',
      summary: 'required',
      duration_s: 'required',
      rooms: 'required',
      age_fit: 'required',
      depth: 'required',
      stimulation: 'required',
      sponsor_segments: 'required',
      made_for_kids: 'required',
      decision: 'required',
      decided_by: 'required',
      decided_at: 'required',
      game: 'optional',
      parts: 'optional',
      supplies: 'optional',
      difficulty: 'optional',
      reviews: 'optional',
      review_notes: 'optional',
      sample: 'optional',
    } satisfies Fields<VideoEntry>,
    '/$defs/video/properties/sponsor_segments/items': {
      start_s: 'required',
      end_s: 'required',
    } satisfies Fields<SponsorSegment>,
    '/$defs/video/properties/parts/items': {
      title: 'required',
      start_s: 'required',
      end_s: 'required',
    } satisfies Fields<VideoPart>,
  },
};

/** Each enum (or const) in the schemas, by file and JSON pointer, with the values its TypeScript type allows. */
const ENUMS: Record<string, Record<string, Record<string, true>>> = {
  'rooms.schema.json': {
    '/properties/rooms/items/properties/ageBands/items': { '10-11': true, '12-14': true } satisfies Values<
      Room['ageBands'][number]
    >,
  },
  'channel.schema.json': {
    '/properties/source': { youtube: true } satisfies Values<Channel['source']>,
    '/properties/age_band': { '10-11': true, '12-14': true } satisfies Values<Channel['age_band']>,
    '/properties/trust_tier': { probation: true, trusted: true, removed: true } satisfies Values<Channel['trust_tier']>,
  },
  'videos.schema.json': {
    '/$defs/video/properties/type': { video: true } satisfies Values<VideoEntry['type']>,
    '/$defs/video/properties/source': { youtube: true } satisfies Values<VideoEntry['source']>,
    '/$defs/video/properties/age_fit': { '10+': true, '12+': true, excluded: true } satisfies Values<
      VideoEntry['age_fit']
    >,
    '/$defs/video/properties/depth': { intro: true, curious: true, deep: true } satisfies Values<VideoEntry['depth']>,
    '/$defs/video/properties/stimulation': { calm: true, lively: true, intense: true } satisfies Values<
      VideoEntry['stimulation']
    >,
    '/$defs/video/properties/decision': { approved: true, rejected: true, pending: true } satisfies Values<
      VideoEntry['decision']
    >,
    '/$defs/video/properties/supplies/items': {
      pencil: true,
      eraser: true,
      paper: true,
      sharpener: true,
      pen: true,
      markers: true,
      'coloured-pencils': true,
      crayons: true,
      ruler: true,
      paint: true,
      brush: true,
      'water-cup': true,
      scissors: true,
      glue: true,
    } satisfies Values<NonNullable<VideoEntry['supplies']>[number]>,
    '/$defs/video/properties/difficulty': { easy: true, medium: true, challenge: true } satisfies Values<
      NonNullable<VideoEntry['difficulty']>
    >,
    '/$defs/video/properties/reviews/items': { '2026-12-transcript': true } satisfies Values<
      NonNullable<VideoEntry['reviews']>[number]
    >,
  },
};

interface SchemaNode {
  properties?: Record<string, SchemaNode>;
  required?: string[];
  enum?: unknown[];
  const?: unknown;
}

const schemaDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../catalog/schema');
const readSchema = (file: string): SchemaNode => JSON.parse(fs.readFileSync(path.join(schemaDir, file), 'utf8'));

/** The node at a JSON pointer like /properties/rooms/items. */
function at(schema: SchemaNode, pointer: string): SchemaNode {
  let node: unknown = schema;
  for (const part of pointer.split('/').slice(1)) node = (node as Record<string, unknown>)[part];
  return node as SchemaNode;
}

/** JSON pointers of every object (a node with properties) and every enum or const in a schema. */
function find(node: unknown, pointer = '', found = { objects: [] as string[], enums: [] as string[] }) {
  if (typeof node !== 'object' || node === null || Array.isArray(node)) return found;
  if ('properties' in node) found.objects.push(pointer);
  if ('enum' in node || 'const' in node) found.enums.push(pointer);
  for (const [key, child] of Object.entries(node)) find(child, `${pointer}/${key}`, found);
  return found;
}

/** An object node's fields, each marked required or optional. */
function fieldsOf(node: SchemaNode, pointer: string): Record<string, 'required' | 'optional'> {
  const fields: Record<string, 'required' | 'optional'> = {};
  for (const key of Object.keys(node.properties ?? {})) {
    fields[key] = node.required?.includes(key) ? 'required' : 'optional';
  }
  // Every catalog file may name its schema, for editors. That key isn't part of the data.
  if (pointer === '') delete fields.$schema;
  return fields;
}

const sorted = (values: unknown[]) => [...values].map(String).sort();
/** Test names: the pointer, or (top) for the file itself. */
const labelled = <T>(table: Record<string, T> = {}) =>
  Object.entries(table).map(([pointer, value]) => [pointer || '(top)', pointer, value] as const);

describe.each(Object.keys(OBJECTS))('%s agrees with types.ts', (file) => {
  const schema = readSchema(file);
  const { objects, enums } = find(schema);

  it('every object and enum in the schema has a table in this test', () => {
    expect(sorted(objects)).toEqual(sorted(Object.keys(OBJECTS[file] ?? {})));
    expect(sorted(enums)).toEqual(sorted(Object.keys(ENUMS[file] ?? {})));
  });

  it.each(labelled(OBJECTS[file]))('fields of %s', (_label, pointer, fields) => {
    expect(fieldsOf(at(schema, pointer), pointer)).toEqual(fields);
  });

  it.each(labelled(ENUMS[file]))('values of %s', (_label, pointer, values) => {
    const node = at(schema, pointer);
    expect(sorted(node.enum ?? [node.const])).toEqual(sorted(Object.keys(values)));
  });
});
