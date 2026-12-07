import {useEffect, useRef} from 'react';
import TEIText from '@dracor/react/TEIText';
import {highlightWords, whenRendered} from '../../teiHighlight';

interface Props {
  url: string;
  words: string[];
}

/** A passage of TEI (from DTS), rendered with the words highlighted. */
export default function TeiPassage({url, words}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const key = words.join('|');
  useEffect(() => {
    if (!ref.current) return;
    return whenRendered(ref.current, (text) =>
      highlightWords(text, key.split('|'))
    );
  }, [url, key]);
  return (
    <div
      ref={ref}
      className="search-passage mt-2 max-h-96 overflow-y-auto rounded border border-gray-200 bg-white px-4 py-2 text-base"
    >
      <TEIText url={url} />
    </div>
  );
}
