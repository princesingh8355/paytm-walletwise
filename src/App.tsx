import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from '@/components/Layout'
import { useWallet } from '@/context/WalletContext'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { RefundGuardianPage } from '@/pages/RefundGuardianPage'
import { SpendingTrackerPage } from '@/pages/SpendingTrackerPage'
import { SmartPocketsPage } from '@/pages/SmartPocketsPage'
import { SafeToSpendPage } from '@/pages/SafeToSpendPage'
import { MerchantOffersPage } from '@/pages/MerchantOffersPage'
import { AssistantPage } from '@/pages/AssistantPage'
import { SettingsPage } from '@/pages/SettingsPage'

function ProtectedApp() {
  const { state } = useWallet()
  if (!state.isAuthenticated) {
    return <Navigate to="/login" replace />
  }
  return <Layout />
}

export default function App() {
  const { state } = useWallet()

  return (
    <HashRouter>
      <Routes>
        <Route
          path="/login"
          element={state.isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />}
        />
        <Route element={<ProtectedApp />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/refund-guardian" element={<RefundGuardianPage />} />
          <Route path="/spending" element={<SpendingTrackerPage />} />
          <Route path="/pockets" element={<SmartPocketsPage />} />
          <Route path="/safe-to-spend" element={<SafeToSpendPage />} />
          <Route path="/offers" element={<MerchantOffersPage />} />
          <Route path="/assistant" element={<AssistantPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
        <Route path="*" element={<Navigate to={state.isAuthenticated ? '/' : '/login'} replace />} />
      </Routes>
    </HashRouter>
  )
}
