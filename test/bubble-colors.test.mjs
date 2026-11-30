import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { BUBBLE_COLOR_PRESETS, createBubbleColorStore } from '../agy-capsule/sidecars/agy_capsule/bubble_colors.mjs';
import { buildRuntimeBundle } from '../agy-capsule/sidecars/agy_capsule/deck_injector.mjs';

test('bubble color store persists patches, clears colors, and ignores invalid entries', () => {
  const dir = mkdtempSync(join(tmpdir(), 'agy-bubble-colors-'));
  const filePath = join(dir, 'bubble-colors.json');
  try {
    const store = createBubbleColorStore(filePath);
    assert.deepEqual(store.readAll(), {});
    assert.deepEqual(store.readConversation('conv-1'), {});

    store.applyPatches([
      { convId: 'conv-1', turnKey: '0', colorId: 'blue' },
      { convId: 'conv-1', turnKey: '2', colorId: 'rose' },
      { convId: 'conv-1', turnKey: '4', colorId: 'invalid-color' },
      { convId: '', turnKey: '0', colorId: 'green' },
    ]);
    assert.deepEqual(store.readConversation('conv-1'), { '0': 'blue', '2': 'rose' });

    // Re-open from disk to verify persistence.
    const store2 = createBubbleColorStore(filePath);
    assert.deepEqual(store2.readConversation('conv-1'), { '0': 'blue', '2': 'rose' });

    // Clear one turn and remove the last turn to prune empty conversation objects.
    store2.applyPatches([{ convId: 'conv-1', turnKey: '0', colorId: '' }]);
    assert.deepEqual(store2.readConversation('conv-1'), { '2': 'rose' });
    store2.applyPatches([{ convId: 'conv-1', turnKey: '2', colorId: '' }]);
    assert.deepEqual(store2.readAll(), {});

    // Corrupted JSON recovers cleanly.
    writeFileSync(filePath, '{bad json', 'utf8');
    assert.deepEqual(store2.readAll(), {});
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('runtime bundle includes bubble color runtime and curated presets', () => {
  assert.ok(BUBBLE_COLOR_PRESETS.length >= 6);
  const { code, hash } = buildRuntimeBundle(12345);
  assert.ok(hash && hash.length === 16);
  assert.ok(code.includes('createBubbleColorRuntime'));
  assert.ok(code.includes('BUBBLE_COLOR_PRESETS'));
  assert.ok(code.includes('agy-turn-color-btn'));
});
