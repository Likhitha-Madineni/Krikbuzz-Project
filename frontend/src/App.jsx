import { useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './routes/ProtectedRoute';
import OverviewPage from './pages/OverviewPage';
import LiveMatchPage from './pages/LiveMatchPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import ProfilePage from './pages/ProfilePage';
import NotFoundPage from './pages/NotFoundPage';

function AppShell() {
  const location = useLocation();
  const isAuthPage = location.pathname === '/login' || location.pathname === '/signup';

  const [notifEnabled, setNotifEnabled] = useState(
    () => typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted'
  );

  const handleToggleNotif = async () => {
    if (!('Notification' in window)) return;
    if (notifEnabled) {
      setNotifEnabled(false);
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifEnabled(perm === 'granted');
  };

  if (isAuthPage) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
      </Routes>
    );
  }

  return (
    <div className="flex min-h-[100dvh] flex-col">
      <a href="#main" className="kb-btn-primary sr-only z-50 focus:not-sr-only focus:fixed focus:left-4 focus:top-3">Skip to content</a>
      <Navbar notifEnabled={notifEnabled} onToggleNotif={handleToggleNotif} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Routes>
          <Route path="/" element={<OverviewPage />} />
          <Route path="/match/:id" element={<LiveMatchPage notifEnabled={notifEnabled} />} />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppShell />
      </BrowserRouter>
    </AuthProvider>
  );
}
