export type Span =
  | { kind: 'text' | 'bold' | 'italic' | 'code' | 'person' | 'issue'; text: string }
  | { kind: 'link'; text: string; url: string };
export type Block =
  | { kind: 'heading'; spans: Span[] }
  | { kind: 'bullets' | 'numbers' | 'lines' | 'quote'; items: Span[][] }
  | { kind: 'code'; text: string };

const INLINE =
  /`([^`\n]+)`|\*\*(.+?)\*\*|\*([^*\s][^*\n]*)\*|@\[([^\]\n]+)\]|\b([A-Z][A-Z0-9]{1,5}-\d+)\b|\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<>)]+)/g;
const KINDS = ['code', 'bold', 'italic', 'person', 'issue'] as const;
export const spansOf = (text: string): Span[] => {
  const spans: Span[] = [];
  let at = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > at) spans.push({ kind: 'text', text: text.slice(at, match.index) });
    at = match.index + match[0].length;
    const index = match.slice(1, 6).findIndex((part) => part !== undefined);
    const kind = KINDS[index];
    const url = match[7] ?? match[8] ?? '';
    spans.push(kind ? { kind, text: match[index + 1] ?? '' } : { kind: 'link', text: match[6] ?? url, url });
  }
  if (at < text.length) spans.push({ kind: 'text', text: text.slice(at) });
  return spans;
};
const LINES = [
  ['bullets', /^\s*[-*]\s+(.+)/],
  ['numbers', /^\s*\d+[.)]\s+(.+)/],
  ['quote', /^>\s?(.*)/],
] as const;
/** The little of Markdown people write in descriptions. It gives data, never HTML: nothing in one can run. */
export const blocksOf = (content: string): Block[] => {
  const blocks: Block[] = [];
  let code: string[] | null = null;
  let isApart = true;
  for (const text of content.split('\n')) {
    if (/^\s*```/.test(text)) {
      if (code) blocks.push({ kind: 'code', text: code.join('\n') });
      code = code ? null : [];
      isApart = true;
      continue;
    }
    if (code) {
      code.push(text);
      continue;
    }
    if (!text.trim()) {
      isApart = true;
      continue;
    }
    const heading = /^#{1,4}\s+(.+)/.exec(text);
    if (heading) {
      blocks.push({ kind: 'heading', spans: spansOf(heading[1] ?? '') });
      isApart = true;
      continue;
    }
    const found = LINES.map(([kind, pattern]) => ({ kind, line: pattern.exec(text)?.[1] })).find(({ line }) => line !== undefined);
    const kind = found?.kind ?? 'lines';
    const spans = spansOf(found?.line ?? text);
    const last = isApart ? undefined : blocks.at(-1);
    if (last?.kind === kind && 'items' in last) last.items.push(spans);
    else blocks.push({ kind, items: [spans] });
    isApart = false;
  }
  if (code) blocks.push({ kind: 'code', text: code.join('\n') });
  return blocks;
};
