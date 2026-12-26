import { ArrowUpRight } from 'lucide-react';

const SOURCES = [
  { name: 'FanCode', detail: 'Live cricket video in India', url: 'https://www.fancode.com/cricket' },
  { name: 'cricket.com.au', detail: 'Scores and highlights from Australia', url: 'https://www.cricket.com.au/' },
  { name: 'BCCI', detail: 'India fixtures, scores and videos', url: 'https://www.bcci.tv/' },
];

/** Real matches belong to their broadcasters, so this links to the official places to follow them. */
export default function WatchLive() {
  return (
    <section aria-label="Watch real cricket">
      <h3 className="label border-b border-line pb-2">Watch real cricket</h3>
      <ul>
        {SOURCES.map(({ name, detail, url }) => (
          <li key={name} className="border-b border-line">
            <a href={url} target="_blank" rel="noopener noreferrer" className="-mx-2 flex items-center justify-between gap-4 px-2 py-3.5 transition-colors hover:bg-paper-deep">
              <span className="min-w-0">
                <span className="block font-bold">{name}</span>
                <span className="block text-sm text-ink-2">{detail}</span>
              </span>
              <ArrowUpRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="sr-only">Opens in a new tab</span>
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-ink-2">The match on this site is a simulation. These official sites cover the real ones.</p>
    </section>
  );
}
