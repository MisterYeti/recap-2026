import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encryptJson, decryptJson, normalizePass } from '../js/core/crypto.js';

test('aller-retour chiffrement / déchiffrement', async () => {
  const box = await encryptJson({ hello: 'world', n: 21430 }, 'Tea Time', 1000);
  assert.deepEqual(await decryptJson(box, 'tea time'), { hello: 'world', n: 21430 });
  assert.ok(!JSON.stringify(box).includes('world'));
});

test('mauvaise phrase → wrong-pass', async () => {
  const box = await encryptJson({ a: 1 }, 'raviole', 1000);
  await assert.rejects(decryptJson(box, 'ravioli'), /wrong-pass/);
});

test('normalizePass ne garde que lettres et chiffres', () => {
  assert.equal(normalizePass('  Thé, à Rome ! '), 'thearome');
  assert.equal(normalizePass('Fish-and Chips please'), normalizePass('fish and chips, please'));
});

test('gros contenu (photos ~1,5 Mo) : aller-retour sans dépasser la pile', async () => {
  const big = { photo: 'x'.repeat(1_500_000) };
  const box = await encryptJson(big, 'raviole', 1000);
  assert.equal((await decryptJson(box, 'raviole')).photo.length, 1_500_000);
});
