import test from 'node:test';
import assert from 'node:assert/strict';
import { createLeafGeometry, createPetalGeometry, growthState, ROSE_LAYOUT } from '../src/rose.js';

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

test('five roses bloom before the heart and floral name within ten seconds', () => {
  assert.equal(ROSE_LAYOUT.length, 5);
  assert.equal(new Set(ROSE_LAYOUT.map(({ size }) => size)).size, 5);
  assert.ok(ROSE_LAYOUT.every(({ size, delay }) => size > 0 && size <= 1 && delay >= 0));

  const start = growthState(0);
  const stemFinished = growthState(3.45);
  const beforeHeart = growthState(6.54);
  const heartDrawing = growthState(7.2);
  const nameDrawing = growthState(8.4);
  const finish = growthState(10);
  assert.equal(start.stem, 0);
  assert.equal(start.complete, false);
  assert.equal(stemFinished.stem, 1);
  assert.equal(beforeHeart.heart, 0);
  assert.equal(beforeHeart.name, 0);
  assert.ok(heartDrawing.heart > 0);
  assert.equal(heartDrawing.name, 0);
  assert.ok(nameDrawing.name > 0);
  assert.equal(finish.complete, true);
  assert.equal(finish.name, 1);
  assert.equal(finish.glow, 1);
});
