import {highlightWords, resolveRef, whenRendered} from './teiHighlight';

/** A document as CETEIcean renders it, as far as these helpers care. */
function rendered() {
  const root = document.createElement('div');
  root.innerHTML = `
    <tei-tei>
      <tei-text>
        <tei-front><tei-castlist>Personen</tei-castlist></tei-front>
        <tei-body>
          <tei-div id="act1">
            <tei-sp id="a">Erste Rede</tei-sp>
          </tei-div>
          <tei-pb></tei-pb>
          <tei-div id="act2">
            <tei-sp id="b">Ich liebe dich.</tei-sp>
            <tei-stage id="s">Er geht.</tei-stage>
            <tei-sp id="c">Liebe? Ja, Liebe! Liebesbrief.</tei-sp>
          </tei-div>
        </tei-body>
      </tei-text>
    </tei-tei>`;
  return root;
}

test('resolves DTS refs by element name and position', () => {
  const tei = rendered().querySelector('tei-tei')!;
  expect(resolveRef(tei, 'body/div[2]/sp[2]')?.id).toBe('c');
  expect(resolveRef(tei, 'body/div[2]/stage')?.id).toBe('s');
  expect(resolveRef(tei, 'body/div/sp')?.id).toBe('a');
  expect(resolveRef(tei, 'front/castList')?.textContent).toBe('Personen');
  expect(resolveRef(tei, 'body/div[3]/sp')).toBeUndefined();
  expect(resolveRef(tei, 'body/../div')).toBeUndefined();
});

test('highlights whole words regardless of case', () => {
  const sp = rendered().querySelector('#c')!;
  expect(highlightWords(sp, ['liebe'])).toBe(2);
  expect(
    Array.from(sp.querySelectorAll('mark')).map((m) => m.textContent)
  ).toEqual(['Liebe', 'Liebe']);
  expect(sp.textContent).toBe('Liebe? Ja, Liebe! Liebesbrief.');
});

test('waits for CETEIcean to append the document', async () => {
  const root = document.createElement('div');
  const found: string[] = [];
  whenRendered(root, (el) => found.push(el.localName));
  expect(found).toEqual([]);
  root.append(rendered().firstElementChild!);
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(found).toEqual(['tei-tei']);
});
