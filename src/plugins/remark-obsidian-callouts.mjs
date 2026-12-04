// Turns Obsidian callouts (`> [!type] Title`) into styled blocks.
// `[!type]-` renders folded and `[!type]+` renders open, both as <details>.
/** @type {Record<string, string>} */
const GROUPS = {
  note: 'info', info: 'info', todo: 'info', abstract: 'info', summary: 'info', tldr: 'info',
  tip: 'success', hint: 'success', important: 'success', success: 'success', check: 'success', done: 'success',
  question: 'warning', help: 'warning', faq: 'warning', warning: 'warning', caution: 'warning', attention: 'warning',
  failure: 'danger', fail: 'danger', missing: 'danger', danger: 'danger', error: 'danger', bug: 'danger',
  example: 'neutral', quote: 'neutral', cite: 'neutral'
};
const MARKER = /^\[!([\w-]+)\]([+-]?)[ \t]*(.*)$/;

export default function remarkObsidianCallouts() {
  return (/** @type {any} */ tree) => walk(tree);
}

/** @param {any} node */
function walk(node) {
  if (node.type === 'blockquote') convert(node);
  for (const child of node.children ?? []) walk(child);
}

/** @param {any} node */
function convert(node) {
  const paragraph = node.children[0];
  const text = paragraph?.type === 'paragraph' ? paragraph.children[0] : undefined;
  if (text?.type !== 'text') return;

  const newline = text.value.indexOf('\n');
  const match = MARKER.exec(newline === -1 ? text.value : text.value.slice(0, newline));
  if (!match) return;
  const [, rawType, fold, title] = match;
  const type = rawType.toLowerCase();

  // The title is the rest of the marker line, which may continue into formatted inline nodes.
  /** @type {any[]} */
  const label = title ? [{ type: 'text', value: title }] : [];
  if (newline === -1) {
    paragraph.children.shift();
    while (paragraph.children.length) {
      const next = paragraph.children[0];
      if (next.type === 'break') {
        paragraph.children.shift();
        break;
      }
      if (next.type === 'text' && next.value.includes('\n')) {
        const cut = next.value.indexOf('\n');
        if (cut > 0) label.push({ type: 'text', value: next.value.slice(0, cut) });
        next.value = next.value.slice(cut + 1);
        if (!next.value) paragraph.children.shift();
        break;
      }
      label.push(paragraph.children.shift());
    }
  } else {
    text.value = text.value.slice(newline + 1);
  }
  if (!paragraph.children.length) node.children.shift();

  const foldable = fold !== '';
  node.data = {
    hName: foldable ? 'details' : 'div',
    hProperties: {
      className: ['callout', `callout-${GROUPS[type] ?? 'info'}`],
      dataCallout: type,
      ...(fold === '+' ? { open: true } : {})
    }
  };
  node.children.unshift({
    type: 'paragraph',
    data: { hName: foldable ? 'summary' : 'p', hProperties: { className: ['callout-title'] } },
    children: label.length ? label : [{ type: 'text', value: type[0].toUpperCase() + type.slice(1) }]
  });
}
