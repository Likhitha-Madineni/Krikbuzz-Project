import { Link } from 'react-router-dom';
import { Brand } from './Navbar';

export default function Footer() {
  return (
    <footer className="studio">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-10 gap-y-5 py-9 text-sm text-on-coal-2">
        <div>
          <span className="text-on-coal"><Brand onDark /></span>
          <p className="mt-2">Real-time cricket intelligence</p>
        </div>
        <div className="sm:text-right">
          <nav className="flex gap-6 sm:justify-end" aria-label="Footer">
            <Link to="/" className="inline-flex min-h-[44px] min-w-[44px] items-center hover:text-on-coal sm:justify-end">Home</Link>
            <Link to="/match/demo" className="inline-flex min-h-[44px] min-w-[44px] items-center hover:text-on-coal sm:justify-end">Live Match</Link>
            <Link to="/profile" className="inline-flex min-h-[44px] min-w-[44px] items-center hover:text-on-coal sm:justify-end">Profile</Link>
          </nav>
          <p>© 2026 Krikbuzz Live · The demo match is simulated</p>
        </div>
      </div>
    </footer>
  );
}
