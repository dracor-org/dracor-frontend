import {useEffect, useRef} from 'react';
import TEIText from '@dracor/react/TEIText';
import {highlightWords, resolveRef, whenRendered} from '../teiHighlight';
import './TEIPanel.css';

interface Props {
  url: string;
  /** Passage to scroll to and mark, with words to highlight in it. */
  passage?: {ref: string; words: string[]};
}

export default function TEIPanel({url, passage}: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const ref = passage?.ref;
  const words = passage?.words.join('|');

  useEffect(() => {
    if (!frame.current || !ref) return;
    return whenRendered(frame.current, (text) => {
      const target = resolveRef(text, ref);
      if (!target) return;
      target.classList.add('search-target');
      if (words) highlightWords(target, words.split('|'));
      target.scrollIntoView({block: 'center'});
    });
  }, [url, ref, words]);

  return (
    <div className="tei-frame">
      <div ref={frame} className="ceteicean dracor-scrollbar">
        <TEIText url={url} />
      </div>
    </div>
  );
}
