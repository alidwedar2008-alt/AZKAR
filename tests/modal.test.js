import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const styles = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');
const modalStyles = styles.slice(styles.lastIndexOf('/* Silent rose scene'));
const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');

test('rose scene is centered in a viewport-bounded floating window', () => {
  assert.match(modalStyles, /\.flower-stage\{[^}]*position:fixed[^}]*place-items:center/s);
  assert.match(modalStyles, /\.flower-dialog\{[^}]*width:min\(940px,calc\(100vw - 36px\)\)/s);
  assert.match(modalStyles, /height:min\(760px,calc\(100dvh - 36px\)\)/);
  assert.doesNotMatch(modalStyles, /\.flower-dialog\{[^}]*width:100vw/s);
});

test('the canvas fills its scenery and refreshes its size when the window opens', () => {
  assert.match(modalStyles, /\.rose-scenery\{[^}]*inset:0[^}]*width:100%[^}]*height:100%/s);
  assert.match(modalStyles, /#roseCanvas\{[^}]*width:100%[^}]*height:100%/s);
  assert.match(main, /rose\.resize\(\);\s*rose\.start\(\);/);
});
