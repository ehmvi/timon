/**
 * `cn()` knows the charter's type scale: a step is a font size, not a text
 * colour, so it sits beside a colour and replaces another step.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import { cn } from './utils';

test('a step of the scale keeps the text colour beside it', () => {
  assert.equal(cn('text-h1', 'text-primary'), 'text-h1 text-primary');
  assert.equal(cn('text-micro', 'text-muted-foreground'), 'text-micro text-muted-foreground');
});

test('the last step of the scale wins', () => {
  assert.equal(cn('text-h1', 'text-ui'), 'text-ui');
});

test('colours still merge as before', () => {
  assert.equal(cn('text-red-500', 'text-primary'), 'text-primary');
});
