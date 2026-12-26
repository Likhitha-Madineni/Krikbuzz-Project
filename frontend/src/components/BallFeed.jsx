import { useState } from 'react';
import { describeBall, plural, tidyPlurals } from '../utils/formatters';

const SHOWN = 8;

export default function BallFeed({ balls }) {
  const [showAll, setShowAll] = useState(false);

  if (!balls || balls.length === 0) {
    return (
      <div className="py-6">
        <p className="headline text-2xl">Waiting for the next delivery</p>
        <p className="mt-1 text-ink-2">Each ball appears here the moment it is bowled.</p>
      </div>
    );
  }

  const visible = showAll ? balls : balls.slice(0, SHOWN);

  return (
    <div>
      <div role="feed" aria-label="Ball by ball commentary timeline">
        {visible.map((ball, i) => {
          const isWicket = ball.isWicket;
          const isBoundary = !isWicket && ball.extraType === 'NONE' && (ball.runsOffBat === 4 || ball.runsOffBat === 6);
          const dot = i === 0 || isBoundary ? 'bg-orange' : isWicket ? 'bg-red' : 'bg-ink';
          const isNewInnings = i > 0 && visible[i - 1].innings !== ball.innings;
          return (
            <article key={ball.seq} className="relative grid animate-rise grid-cols-[56px_18px_minmax(0,1fr)] gap-x-2 pb-6">
              <p className="figure pt-0.5 text-right text-xl tabular-nums">
                <span className="sr-only">Over </span>{ball.overNotation}
              </p>
              <span className="relative flex justify-center" aria-hidden="true">
                {i < visible.length - 1 && <span className="absolute bottom-[-32px] top-2 w-px bg-line-strong" />}
                <span className={`relative mt-[7px] h-2.5 w-2.5 rounded-full ${dot}`} />
              </span>
              <div className="min-w-0 pl-2">
                {isNewInnings && <p className="label mb-1">Innings {ball.innings}</p>}
                <p className="max-w-[64ch] text-ink-2">
                  <strong className={`font-bold uppercase ${isWicket ? 'text-red' : 'text-ink'}`}>{describeBall(ball)}.</strong>{' '}
                  {ball.commentary ? tidyPlurals(ball.commentary.replace(/^(four|six|dot ball)! /i, '')) : `${ball.bowler} to ${ball.batter}.`}
                  {ball.commentarySource === 'gemini' && <span className="sr-only"> Written by AI.</span>}
                </p>
              </div>
            </article>
          );
        })}
      </div>
      {balls.length > SHOWN && (
        <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className="kb-link min-h-[44px]">
          {showAll ? 'Show fewer balls' : `Show all ${plural(balls.length, 'ball')}`}
        </button>
      )}
    </div>
  );
}
