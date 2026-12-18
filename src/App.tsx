// ============================================================
// RevivePay — Main Application Entry
// ============================================================

import { lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from '@/hooks/useTheme';

import { OverviewPage } from '@/pages/OverviewPage';
import { RecoveryCasesPage } from '@/pages/RecoveryCasesPage';

import SubscriptionsPage from '@/pages/SubscriptionsPage';
import MandatesPage from '@/pages/MandatesPage';
import AIDecisionsPage from '@/pages/AIDecisionsPage';
import CompliancePage from '@/pages/CompliancePage';
import AuditTrailPage from '@/pages/AuditTrailPage';
import SettingsPage from '@/pages/SettingsPage';

const AnalyticsPage = lazy(() => import('@/pages/AnalyticsPage'));
const SimulatorPage = lazy(() => import('@/pages/SimulatorPage').then(m => ({ default: m.SimulatorPage })));

function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<OverviewPage />} />
            <Route path="/cases" element={<RecoveryCasesPage />} />
            <Route path="/subscriptions" element={<SubscriptionsPage />} />
            <Route path="/mandates" element={<MandatesPage />} />
            <Route path="/ai-decisions" element={<AIDecisionsPage />} />
            <Route path="/compliance" element={<CompliancePage />} />
            <Route path="/audit" element={<AuditTrailPage />} />
            <Route path="/analytics" element={<AnalyticsPage />} />
            <Route path="/simulator" element={<SimulatorPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>
        </Routes>
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </ThemeProvider>
  );
}

export default App;
