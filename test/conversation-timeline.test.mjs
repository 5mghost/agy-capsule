import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { readConversationTimeline } from '../agy-capsule/sidecars/agy_capsule/conversation_db.mjs';
import { buildRuntimeBundle } from '../agy-capsule/sidecars/agy_capsule/deck_injector.mjs';
import { DEFAULT_SETTINGS, normalizeSettings } from '../agy-capsule/sidecars/agy_capsule/settings.mjs';

function encodeVarint(n) {
  let v = BigInt(n);
  const out = [];
  do {
    let b = Number(v & 0x7fn);
    v >>= 7n;
    if (v > 0n) b |= 0x80;
    out.push(b);
  } while (v > 0n);
  return Buffer.from(out);
}

function pbField(fieldNumber, wireType, payload) {
  const tag = encodeVarint((fieldNumber << 3) | wireType);
  if (wireType === 0) return Buffer.concat([tag, encodeVarint(payload)]);
  return Buffer.concat([tag, encodeVarint(payload.length), payload]);
}

function makeStepMeta(epochSec, nanos = 0) {
  const ts = Buffer.concat([
    pbField(1, 0, epochSec),
    ...(nanos ? [pbField(2, 0, nanos)] : []),
  ]);
  return pbField(1, 2, ts);
}

function makeStepPayload(text) {
  const userInput = pbField(2, 2, Buffer.from(text, 'utf8'));
  return pbField(19, 2, userInput);
}

test('readConversationTimeline extracts user step timestamps and summaries in order and ignores non-user steps', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-timeline-'));
  const dbPath = join(dir, 'conv.db');
  try {
    const db = new DatabaseSync(dbPath);
    db.exec('CREATE TABLE steps (idx INTEGER PRIMARY KEY, step_type INTEGER, status INTEGER, metadata BLOB, step_payload BLOB)');
    const insert = db.prepare('INSERT INTO steps (idx, step_type, status, metadata, step_payload) VALUES (?, ?, ?, ?, ?)');
    insert.run(0, 14, 3, makeStepMeta(1764480000, 500_000_000), makeStepPayload('\n  第一行问题\n第二行补充'));
    insert.run(1, 15, 3, makeStepMeta(1764480005), Buffer.alloc(0));
    insert.run(2, 14, 3, makeStepMeta(1764480120), makeStepPayload('Second turn question'));
    insert.run(3, 14, 3, Buffer.alloc(0), Buffer.alloc(0));
    db.close();

    const timeline = readConversationTimeline(dbPath);
    assert.deepEqual(timeline, [
      { idx: 0, createdAtMs: 1764480000500, summary: '第一行问题' },
      { idx: 2, createdAtMs: 1764480120000, summary: 'Second turn question' },
      { idx: 3, createdAtMs: 0, summary: '' },
    ]);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('showTimeline setting defaults to true and validates booleans', () => {
  assert.equal(DEFAULT_SETTINGS.showTimeline, true);
  assert.equal(normalizeSettings({ showTimeline: false }).showTimeline, false);
  assert.equal(normalizeSettings({ showTimeline: 'yes' }).showTimeline, true);
});

test('runtime bundle includes conversation timeline runtime and valid syntax', () => {
  const { code, hash } = buildRuntimeBundle(12345);
  assert.ok(hash && hash.length === 16);
  assert.ok(code.includes('createTimelineRuntime'));
  assert.ok(code.includes('TIMELINE_CSS'));
  assert.ok(code.includes('applyTimeline'));
  assert.doesNotThrow(() => new Function(code));
});
