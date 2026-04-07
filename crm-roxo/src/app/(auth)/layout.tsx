import { Zap } from 'lucide-react'

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className="min-h-full flex"
      style={{ background: 'linear-gradient(135deg, #2e1065 0%, #1e1b4b 50%, #0f0f1a 100%)' }}
    >
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-between w-1/2 p-12">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
            style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}
          >
            <Zap className="w-6 h-6 text-white" fill="white" />
          </div>
          <span className="text-white font-bold text-xl">CRM Roxo</span>
        </div>

        <div>
          <h2 className="text-white text-4xl font-bold leading-tight mb-4">
            Atendimento<br />
            <span className="text-purple-400">inteligente</span><br />
            em um só lugar.
          </h2>
          <p className="text-purple-200/70 text-lg">
            WhatsApp e Instagram integrados.<br />
            Gerencie seus leads com eficiência.
          </p>

          <div className="flex gap-6 mt-10">
            <div>
              <p className="text-white text-2xl font-bold">100%</p>
              <p className="text-purple-300 text-sm">Multi-canal</p>
            </div>
            <div>
              <p className="text-white text-2xl font-bold">Realtime</p>
              <p className="text-purple-300 text-sm">Mensagens ao vivo</p>
            </div>
            <div>
              <p className="text-white text-2xl font-bold">Kanban</p>
              <p className="text-purple-300 text-sm">Pipeline visual</p>
            </div>
          </div>
        </div>

        <p className="text-purple-400/50 text-sm">© 2026 CRM Roxo</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center py-12 px-6">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="flex lg:hidden items-center justify-center gap-3 mb-8">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shadow-lg"
              style={{ background: 'linear-gradient(135deg, #7c3aed, #a855f7)' }}
            >
              <Zap className="w-6 h-6 text-white" fill="white" />
            </div>
            <span className="text-white font-bold text-xl">CRM Roxo</span>
          </div>

          <div className="bg-white/95 backdrop-blur-sm rounded-2xl shadow-2xl p-8 border border-white/20">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
