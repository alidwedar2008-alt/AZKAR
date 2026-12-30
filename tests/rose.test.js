import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeafGeometry, createPetalGeometry, growthState } from '../src/rose.js';

test('petal geometry has closed and unfolded morph shapes with finite vertices', () => {
  const geometry = createPetalGeometry({ length: 0.8, width: 0.4, spread: 0.6, drop: 0.2, seed: 4 });
  const closed = geometry.getAttribute('position').array;
  const unfolded = geometry.morphAttributes.position[0].array;
  assert.ok(closed.length > 0);
  assert.equal(closed.length, unfolded.length);
  assert.ok([...closed].every(Number.isFinite));
  assert.ok([...unfolded].every(Number.isFinite));
  assert.ok([...closed].some((value, index) => Math.abs(value - unfolded[index]) > 0.001));
  assert.ok([...geometry.index.array].every((index) => index < geometry.getAttribute('position').count));
});

test('leaf geometry includes a finite, indexed curved surface', () => {
  const geometry = createLeafGeometry(0.7, 0.25, 9);
  assert.ok(geometry.getAttribute('position').count > 100);
  assert.ok(geometry.index.count > 100);
  assert.ok([...geometry.getAttribute('position').array].every(Number.isFinite));
});

test('growth timeline starts closed, grows the stem, and finishes after the bloom', () => {
  const start = growthState(0);
  const stemFinished = growthState(2.65);
  const finish = growthState(7.2);
  assert.equal(start.stem, 0);
  assert.equal(start.complete, false);
  assert.equal(stemFinished.stem, 1);
  assert.equal(stemFinished.complete, false);
  assert.equal(finish.complete, true);
  assert.ok(finish.name > 0.8);
  assert.equal(finish.glow, 1);
});
