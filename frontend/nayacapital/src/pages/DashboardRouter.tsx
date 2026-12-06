import React from 'react'
import { useAuth } from '../contexts/AuthContext'
import { AdminDashboard } from './AdminDashboard'
import { FounderDashboard } from './FounderDashboard'
import { IncubatorDashboard } from './IncubatorDashboard'
import { InvestorDashboard } from './InvestorDashboard'

export const DashboardRouter: React.FC = () => {
  const { user } = useAuth()

  if (!user) return null
  if (user.role === 'admin') return <AdminDashboard />
  if (user.role === 'incubator') return <IncubatorDashboard />
  if (user.role === 'founder') return <FounderDashboard />
  return <InvestorDashboard />
}
