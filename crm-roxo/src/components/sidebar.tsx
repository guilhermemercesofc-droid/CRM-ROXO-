'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import {
  MessageSquare,
  Users,
  Kanban,
  Plug,
  Settings,
  ShieldCheck,
  LogOut,
  Zap,
  LayoutDashboard,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/conversations', label: 'Conversas', icon: MessageSquare },
  { href: '/contacts', label: 'Contatos', icon: Users },
  { href: '/pipeline', label: 'Pipeline', icon: Kanban },
  { href: '/channels', label: 'Canais', icon: Plug },
  { href: '/settings', label: 'Configurações', icon: Settings },
]

export function Sidebar({ isAdmin }: { isAdmin?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()

  async function handleLogout() {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <aside
      className="flex flex-col w-16 lg:w-60 h-full flex-shrink-0"
      style={{
        background: 'linear-gradient(180deg, #2e1065 0%, #1e1b4b 100%)',
      }}
    >
      {/* Logo */}
      <div className="flex items-center gap-3 px-4 h-16 border-b border-white/10">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 shadow-lg"
          style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}
        >
          <Zap className="w-5 h-5 text-white" fill="white" />
        </div>
        <div className="hidden lg:block">
          <p className="text-white font-bold text-sm leading-none">CRM Roxo</p>
          <p className="text-purple-300 text-xs mt-0.5">Atendimento Pro</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 space-y-0.5 px-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href)
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
                active
                  ? 'bg-white/15 text-white shadow-sm border border-white/10'
                  : 'text-purple-200/70 hover:bg-white/8 hover:text-white'
              )}
            >
              <Icon
                className={cn('w-5 h-5 flex-shrink-0', active ? 'text-purple-300' : 'text-purple-400/70')}
              />
              <span className="hidden lg:block">{label}</span>
              {active && (
                <span className="hidden lg:block ml-auto w-1.5 h-1.5 rounded-full bg-purple-400" />
              )}
            </Link>
          )
        })}

        {isAdmin && (
          <Link
            href="/admin"
            className={cn(
              'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150',
              pathname.startsWith('/admin')
                ? 'bg-white/15 text-white shadow-sm border border-white/10'
                : 'text-purple-200/70 hover:bg-white/8 hover:text-white'
            )}
          >
            <ShieldCheck
              className={cn('w-5 h-5 flex-shrink-0', pathname.startsWith('/admin') ? 'text-purple-300' : 'text-purple-400/70')}
            />
            <span className="hidden lg:block">Admin</span>
          </Link>
        )}
      </nav>

      {/* Divider */}
      <div className="mx-4 border-t border-white/10" />

      {/* Logout */}
      <div className="px-2 py-4">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-purple-200/70 hover:bg-red-500/15 hover:text-red-300 transition-all duration-150"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className="hidden lg:block">Sair</span>
        </button>
      </div>
    </aside>
  )
}
