import { createFileRoute, redirect } from '@tanstack/react-router'
import DashboardPage from '../components/DashboardPage'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('accessToken')
      if (!token) throw redirect({ to: '/' })
    }
  },
  component: DashboardPage,
})
