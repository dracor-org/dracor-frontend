/**
 * Helpers for pointing at a passage in a TEI document rendered by CETEIcean,
 * which turns every TEI element into a `tei-<name>` custom element and keeps
 * the document's structure.
 */

/**
 * Find the element a DTS ref of DraCor points at. Refs are paths of element
 * names with positions among siblings of that name, relative to `tei:text`
 * (`body/div[2]/div[1]/sp[3]`).
 */
export function resolveRef(
  rendered: Element,
  ref: string
): Element | undefined {
  let current: Element | undefined =
    rendered.localName === 'tei-text'
      ? rendered
      : (rendered.querySelector('tei-text') ?? undefined);
  for (const step of ref.split('/').filter(Boolean)) {
    const m = /^([A-Za-z]+)(?:\[(\d+)\])?$/.exec(step);
    if (!m || !current) return undefined;
    const name = `tei-${m[1].toLowerCase()}`;
    const position = Number(m[2] ?? 1);
    current = Array.from(current.children).filter(
      (child) => child.localName === name
    )[position - 1];
  }
  return current;
}

function escape(word: string) {
  return word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Wrap the occurrences of the words in the text of an element in `<mark>`,
 * matching whole words regardless of case.
 */
export function highlightWords(element: Element, words: string[]): number {
  const unique = [
    ...new Set(words.map((w) => w.toLowerCase()).filter(Boolean)),
  ];
  if (unique.length === 0) return 0;
  const pattern = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:${unique.map(escape).join('|')})(?![\\p{L}\\p{N}])`,
    'giu'
  );
  const doc = element.ownerDocument;
  const walker = doc.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  let count = 0;
  for (const node of nodes) {
    const text = node.data;
    pattern.lastIndex = 0;
    if (!pattern.test(text)) continue;
    pattern.lastIndex = 0;
    const fragment = doc.createDocumentFragment();
    let last = 0;
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      fragment.append(text.slice(last, start));
      const mark = doc.createElement('mark');
      mark.className = 'search-hit';
      mark.textContent = match[0];
      fragment.append(mark);
      last = start + match[0].length;
      count++;
    }
    fragment.append(text.slice(last));
    node.replaceWith(fragment);
  }
  return count;
}

/**
 * Run `apply` with the rendered document (`tei-tei`, or `tei-text` for a
 * fragment) once it is in `root`: right away if it is,
 * otherwise as soon as CETEIcean appends it. Returns a cleanup function.
 */
export function whenRendered(
  root: Element,
  apply: (text: Element) => void
): () => void {
  const find = () => root.querySelector('tei-text, tei-tei');
  const found = find();
  if (found) {
    apply(found);
    return () => {};
  }
  const observer = new MutationObserver(() => {
    const text = find();
    if (text) {
      observer.disconnect();
      apply(text);
    }
  });
  observer.observe(root, {childList: true, subtree: true});
  return () => observer.disconnect();
}
