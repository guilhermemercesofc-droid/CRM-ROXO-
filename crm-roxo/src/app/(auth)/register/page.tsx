'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function RegisterPage() {
  const router = useRouter()
  const [form, setForm] = useState({ name: '', workspaceName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function update(field: string, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    // 1. Create user + workspace via server API (uses service role, bypasses RLS)
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    })

    const data = await res.json()

    if (!res.ok) {
      setError(data.error ?? 'Erro ao criar conta.')
      setLoading(false)
      return
    }

    // 2. Sign in with the new credentials
    const supabase = createClient()
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: form.email,
      password: form.password,
    })

    if (signInError) {
      setError('Conta criada! Faça login para continuar.')
      setLoading(false)
      router.push('/login')
      return
    }

    router.push('/conversations')
    router.refresh()
  }

  return (
    <div>
      <h2 className="text-2xl font-bold text-gray-900 mb-1">Criar seu workspace</h2>
      <p className="text-gray-500 text-sm mb-6">Comece agora, é gratuito</p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          id="name"
          label="Seu nome"
          placeholder="João Silva"
          value={form.name}
          onChange={(e) => update('name', e.target.value)}
          required
        />
        <Input
          id="workspaceName"
          label="Nome do workspace"
          placeholder="Minha Empresa"
          value={form.workspaceName}
          onChange={(e) => update('workspaceName', e.target.value)}
          required
        />
        <Input
          id="email"
          type="email"
          label="Email"
          placeholder="seu@email.com"
          value={form.email}
          onChange={(e) => update('email', e.target.value)}
          required
        />
        <Input
          id="password"
          type="password"
          label="Senha"
          placeholder="Mínimo 6 caracteres"
          value={form.password}
          onChange={(e) => update('password', e.target.value)}
          minLength={6}
          required
        />

        {error && (
          <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
        )}

        <Button type="submit" className="w-full" size="lg" loading={loading}>
          Criar conta
        </Button>
      </form>

      <p className="text-center text-sm text-gray-600 mt-6">
        Já tem conta?{' '}
        <Link href="/login" className="text-purple-600 font-medium hover:underline">
          Entrar
        </Link>
      </p>
    </div>
  )
}
