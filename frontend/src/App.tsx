import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { Footer } from './components/layout/Footer'
import { Navbar } from './components/layout/Navbar'
import { ProtectedRoute } from './components/layout/ProtectedRoute'
import { AuthProvider } from './contexts/AuthContext'
import { AdminDashboard } from './pages/AdminDashboard'
import { DashboardRouter } from './pages/DashboardRouter'
import { FBRLaunchpadPage } from './pages/FBRLaunchpadPage'
import { IncubatorDashboard } from './pages/IncubatorDashboard'
import { KYCPage } from './pages/KYCPage'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'
import { SecondaryMarketPage } from './pages/SecondaryMarketPage'
import { SharkDealsPage } from './pages/SharkDealsPage'
import { StartupCreatePage } from './pages/StartupCreatePage'
import { StartupDetailPage } from './pages/StartupDetailPage'
import { StartupListPage } from './pages/StartupListPage'
import { VerifyEmailPage } from './pages/VerifyEmailPage'
import { WalletPage } from './pages/WalletPage'

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-[#FAFCFA] text-[#0A0F0D]">
          <Navbar />
          <main className="flex-1">
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />
              <Route path="/startups" element={<StartupListPage />} />
              <Route path="/startups/:id" element={<StartupDetailPage />} />
              <Route path="/deals" element={<SharkDealsPage />} />
              <Route path="/exchange" element={<SecondaryMarketPage />} />
              <Route path="/fbr-launchpad" element={<FBRLaunchpadPage />} />

              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute>
                    <DashboardRouter />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/kyc"
                element={
                  <ProtectedRoute>
                    <KYCPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/escrow"
                element={
                  <ProtectedRoute>
                    <WalletPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/wallet"
                element={
                  <ProtectedRoute>
                    <WalletPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <ProtectedRoute>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/new"
                element={
                  <ProtectedRoute allowedRoles={['founder', 'admin']}>
                    <StartupCreatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/founder/create-startup"
                element={
                  <ProtectedRoute allowedRoles={['founder', 'admin']}>
                    <StartupCreatePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/incubator"
                element={
                  <ProtectedRoute allowedRoles={['incubator', 'admin']}>
                    <IncubatorDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#052E16',
                color: '#FFFFFF',
                border: '1px solid #16A34A',
                fontSize: '13px',
                borderRadius: '14px',
              },
            }}
          />
        </div>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
