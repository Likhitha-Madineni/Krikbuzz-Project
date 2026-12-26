import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="wrap py-20">
      <h1 className="headline text-5xl sm:text-7xl">Page not found.</h1>
      <p className="mt-3 text-lg text-ink-2">That address leads nowhere, but the match is still on.</p>
      <Link to="/match/demo" className="kb-btn-primary mt-6">Open live match</Link>
    </div>
  );
}
