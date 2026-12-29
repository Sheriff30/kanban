import { expect, it } from 'vite-plus/test';

import { blocksOf, spansOf } from './markdown';

it('reads what people write', () => {
  expect(
    blocksOf('### Why\nTwo\nlines\n\n1. a\n2. b\n- c\n```\n- raw\n```').map((block) => [
      block.kind,
      'items' in block ? block.items.length : 0,
    ]),
  ).toEqual([
    ['heading', 0],
    ['lines', 2],
    ['numbers', 2],
    ['bullets', 1],
    ['code', 0],
  ]);
  expect(spansOf('Hi @[Omar Adel], see WAS-12 or **this** https://a.co').map(({ kind, text }) => `${kind}:${text}`)).toEqual([
    'text:Hi ',
    'person:Omar Adel',
    'text:, see ',
    'issue:WAS-12',
    'text: or ',
    'bold:this',
    'text: ',
    'link:https://a.co',
  ]);
  expect(spansOf('[x](javascript:alert(1))').every(({ kind }) => kind === 'text')).toBe(true);
});
