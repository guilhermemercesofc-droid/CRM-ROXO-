import { redirect } from 'next/navigation'
import { Sidebar } from '@/components/sidebar'
import { isPreviewMode, mockProfile } from '@/lib/preview'

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let role: 'admin' | 'agent' = 'admin'

  if (!isPreviewMode) {
    const { createClient } = await import('@/lib/supabase/server')
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) redirect('/login')

    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .single()

    role = profile?.role ?? 'agent'
  }

  return (
    <div className="flex h-full">
      <Sidebar isAdmin={role === 'admin'} />
      <main className="flex-1 overflow-hidden flex flex-col">
        {children}
      </main>
    </div>
  )
}
