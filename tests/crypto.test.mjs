import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encryptJson, decryptJson, normalizePass } from '../js/core/crypto.js';

test('aller-retour chiffrement / déchiffrement', async () => {
  const box = await encryptJson({ hello: 'world', n: 42 }, 'Tea Time', 1000);
  assert.deepEqual(await decryptJson(box, 'tea time'), { hello: 'world', n: 42 });
  assert.ok(!JSON.stringify(box).includes('world'));
});

test('plusieurs phrases ouvrent le même contenu (emplacements de clé)', async () => {
  const box = await encryptJson({ ok: true }, ['gnocchi', 'tortellini'], 1000);
  assert.equal(box.slots.length, 2);
  for (const p of ['gnocchi', 'Gnocchis', 'TORTELLINI', 'tortellinis !']) assert.deepEqual(await decryptJson(box, p), { ok: true });
  await assert.rejects(decryptJson(box, 'lasagne'), /wrong-pass/);
});

test('mauvaise phrase → wrong-pass', async () => {
  const box = await encryptJson({ a: 1 }, 'scone', 1000);
  await assert.rejects(decryptJson(box, 'muffin'), /wrong-pass/);
});

test('normalizePass : lettres et chiffres seulement, « s » final ignoré', () => {
  assert.equal(normalizePass('  Thé, à Rome ! '), 'thearome');
  assert.equal(normalizePass('Fish-and Chips please'), normalizePass('fish and chips, please'));
  assert.equal(normalizePass('Scones'), normalizePass('scone'));
  assert.equal(normalizePass('s'), 's');
});

test('gros contenu (photos ~1,5 Mo) : aller-retour sans dépasser la pile', async () => {
  const big = { photo: 'x'.repeat(1_500_000) };
  const box = await encryptJson(big, 'crumpet', 1000);
  assert.equal((await decryptJson(box, 'crumpet')).photo.length, 1_500_000);
});
