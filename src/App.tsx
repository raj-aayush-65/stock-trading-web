import { ProfileScreen } from '@/features/profile/ProfileScreen';
import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/features/auth/AuthContext';
import { LoginScreen } from '@/features/auth/LoginScreen';
import { SignupScreen } from '@/features/auth/SignupScreen';
import { RequireAuth } from '@/features/auth/RequireAuth';
import { DashboardScreen } from '@/features/dashboard/DashboardScreen';
import { ChatScreen } from '@/features/chat/ChatScreen';
import { MarketSearchScreen } from '@/features/market/MarketSearchScreen';
import { InstrumentDetailScreen } from '@/features/market/InstrumentDetailScreen';
import { WatchlistsScreen } from '@/features/market/WatchlistsScreen';
import { ScannerScreen } from '@/features/scanner/ScannerScreen';
import { IndiaFoCatalogueScreen } from '@/features/india/IndiaFoCatalogueScreen';
import { AppLayout } from '@/app/AppLayout';
import { ToastViewport, useTheme } from '@/ui';

export function App() {
  const { color } = useTheme();

  // Paint the page background/foreground so areas outside the content (and the
  // browser's overscroll) follow the active theme.
  useEffect(() => {
    document.body.style.backgroundColor = color.background;
    document.body.style.color = color.text;
  }, [color]);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginScreen />} />
          <Route path="/signup" element={<SignupScreen />} />
          {/* Guard -> persistent shell -> routed content */}
          <Route element={<RequireAuth />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<DashboardScreen />} />
              <Route path="/profile" element={<ProfileScreen />} />
              <Route path="/chat" element={<ChatScreen />} />
              <Route path="/market" element={<MarketSearchScreen />} />
              <Route path="/market/:symbol" element={<InstrumentDetailScreen />} />
              <Route path="/watchlists" element={<WatchlistsScreen />} />
              <Route path="/scanner" element={<ScannerScreen />} />
              <Route path="/india/fo" element={<IndiaFoCatalogueScreen />} />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
      <ToastViewport />
    </AuthProvider>
  );
}
