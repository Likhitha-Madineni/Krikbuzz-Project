import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 text-center">
      <div className="font-display text-7xl font-bold text-emerald-400">404</div>
      <h1 className="mt-2 font-display text-2xl font-bold text-white">Page not found</h1>
      <p className="mt-2 text-sm text-slate-400">Head back to the live match centre so you don&apos;t miss a delivery.</p>
      <Link to="/match/demo" className="kb-btn-primary mt-6 px-6">
        <Radio className="h-4 w-4" />
        Open Live Match
      </Link>
    </div>
  );
}
