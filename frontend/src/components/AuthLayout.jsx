import { Link } from 'react-router-dom';
import { useMatchStream } from '../hooks/useMatchStream';
import { describeBall } from '../utils/formatters';
import { Brand } from './Navbar';

/** Login and signup: the form beside the match being played right now. */
export default function AuthLayout({ title, intro, children }) {
  const { scoreboard, balls } = useMatchStream('demo');

  return (
    <div className="grid min-h-[100dvh] grid-cols-1 lg:grid-cols-2">
      <div className="studio flex flex-col px-5 pb-6 pt-4 sm:px-8 lg:px-14 lg:pb-14 lg:pt-8">
        <Link to="/" aria-label="Krikbuzz Live home" className="inline-flex min-h-[44px] items-center"><Brand onDark /></Link>
        {scoreboard && (
          <section aria-label="Live score" className="mt-4 lg:my-auto">
            <p className="text-sm text-on-coal-2">
              <strong className="mr-2 font-bold uppercase text-orange"><span className="mr-1 inline-block h-2.5 w-2.5 rounded-full bg-current" aria-hidden="true" />Live</strong>
              Over {scoreboard.overs} of {scoreboard.totalOvers}
            </p>
            <h2 className="headline mt-2 text-2xl uppercase lg:text-4xl">
              {scoreboard.battingTeam} <span className="mx-1 font-semibold lowercase text-on-coal-2">vs</span> <span className="text-on-coal-2">{scoreboard.bowlingTeam}</span>
            </h2>
            <p className="figure mt-1 text-8xl tracking-[-0.045em] lg:text-[13rem]">{scoreboard.totalRuns}/{scoreboard.wickets}</p>
            {balls[0] && (
              <p key={balls[0].seq} className="hidden animate-rise text-lg lg:block">
                <strong className="font-bold uppercase text-ice">{describeBall(balls[0])}.</strong> {balls[0].bowler} to {balls[0].batter}
              </p>
            )}
          </section>
        )}
      </div>

      <main className="px-5 py-9 sm:px-8 lg:flex lg:items-center lg:px-14">
        <div className="mx-auto w-full max-w-[440px]">
          <h1 className="headline text-5xl sm:text-6xl">{title}</h1>
          <p className="mb-7 mt-2 text-lg text-ink-2">{intro}</p>
          {children}
        </div>
      </main>
    </div>
  );
}
