import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import { DashboardLayout } from './layouts/DashboardLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { useAuth } from './context/AuthContext';
import useAppStore from './store/appStore';

import Login from './pages/Login';
import OverviewPage from './pages/OverviewPage';
import ClientsPage from './pages/ClientsPage';
import ClientProfilePage from './pages/ClientProfilePage';
import CompliancePage from './pages/CompliancePage';
import DocumentsPage from './pages/DocumentsPage';
import NoticesPage from './pages/NoticesPage';
import NoticePreviewPage from './pages/NoticePreviewPage';
import InvoicesPage from './pages/InvoicesPage';
import GenerateInvoicePage from './pages/GenerateInvoicePage';
import MisPage from './pages/MisPage';
import GstReconPage from './pages/GstReconPage';
import UpdatesPage from './pages/UpdatesPage';
import SettingsPage from './pages/SettingsPage';
import StaffAssignmentsPage from './pages/StaffAssignmentsPage';

function LoginGuard() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-canvas">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-3 border-brand-200 border-t-brand-600 rounded-full animate-spin" />
          <p className="text-sm text-ink-muted">Loading...</p>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/overview" replace />;
  }

  return <Login />;
}

function AppContent() {
  const { user, loading } = useAuth();
  const fetchAll = useAppStore((s) => s.fetchAll);

  useEffect(() => {
    if (user && !loading) {
      fetchAll();
    }
  }, [user, loading, fetchAll]);

  return (
    <ConfigProvider
      theme={{
        token: {
          colorPrimary: '#8b5cf6',
          colorInfo: '#8b5cf6',
          colorSuccess: '#16A34A',
          colorWarning: '#D97706',
          colorError: '#DC2626',
          colorText: '#111834',
          colorTextSecondary: '#6B7280',
          colorBorder: '#F0F0F0',
          colorBgContainer: '#FFFFFF',
          colorBgLayout: '#FAFAFF',
          borderRadius: 14,
          fontFamily: '"Inter", "SF Pro Text", system-ui, sans-serif',
          boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
          controlHeight: 40,
        },
        components: {
          Button: {
            borderRadius: 999,
            controlHeight: 40,
            primaryShadow: '0 4px 9px rgba(58,16,206,0.25)',
          },
          Card: {
            borderRadiusLG: 16,
            paddingLG: 20,
            boxShadowTertiary: '0 2px 10px rgba(0,0,0,0.04)',
          },
          Table: {
            headerBg: '#F8F9FC',
            headerColor: '#6B7280',
            rowHoverBg: '#F8F9FC',
            borderColor: '#F0F0F0',
          },
          Input: {
            borderRadius: 14,
            controlHeight: 48,
            activeBorderColor: '#8b5cf6',
            activeShadow: '0 0 0 3px rgba(139,92,246,0.15)',
          },
          Modal: {
            borderRadiusLG: 24,
          },
          Tag: {
            borderRadiusSM: 999,
          },
          Select: {
            controlHeight: 40,
          },
        },
      }}
    >
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<ErrorBoundary><LoginGuard /></ErrorBoundary>} />
          <Route path="/" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
            <Route index element={<ErrorBoundary><Navigate to="/overview" replace /></ErrorBoundary>} />
            <Route path="overview" element={<ErrorBoundary><OverviewPage /></ErrorBoundary>} />
            <Route path="clients/:clientId" element={<ErrorBoundary><ClientProfilePage /></ErrorBoundary>} />
            <Route path="clients" element={<ErrorBoundary><ClientsPage /></ErrorBoundary>} />
            <Route path="compliance" element={<ErrorBoundary><CompliancePage /></ErrorBoundary>} />
            <Route path="documents" element={<ErrorBoundary><DocumentsPage /></ErrorBoundary>} />
            <Route path="notices/preview/:noticeId" element={<ErrorBoundary><NoticePreviewPage /></ErrorBoundary>} />
            <Route path="notices" element={<ErrorBoundary><NoticesPage /></ErrorBoundary>} />
            <Route path="invoices/generate" element={<ErrorBoundary><GenerateInvoicePage /></ErrorBoundary>} />
            <Route path="invoices" element={<ErrorBoundary><InvoicesPage /></ErrorBoundary>} />
            <Route path="mis" element={<ErrorBoundary><MisPage /></ErrorBoundary>} />
            <Route path="gst-recon" element={<ErrorBoundary><GstReconPage /></ErrorBoundary>} />
            <Route path="updates" element={<ErrorBoundary><UpdatesPage /></ErrorBoundary>} />
            <Route path="settings" element={<ErrorBoundary><SettingsPage /></ErrorBoundary>} />
            <Route path="staff-assignments" element={<ErrorBoundary><StaffAssignmentsPage /></ErrorBoundary>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ConfigProvider>
  );
}

function App() {
  return <AppContent />;
}

export default App;