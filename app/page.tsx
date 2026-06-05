import { connection } from 'next/server'
import { redirect } from 'next/navigation'

import DashboardShell from '@/components/DashboardShell'
import { getAuthSession, getOnboardingProfile } from '@/lib/auth/session'
import { getDashboardSnapshot } from '@/lib/dashboard/service'

export default async function HomePage() {
  await connection()

  const session = await getAuthSession()

  if (!session) {
    redirect('/login')
  }

  const profile = await getOnboardingProfile()

  if (!profile) {
    redirect('/onboarding')
  }

  const dashboard = await getDashboardSnapshot({ session, profile })

  return <DashboardShell dashboard={dashboard} />
}
//notes: optimized 