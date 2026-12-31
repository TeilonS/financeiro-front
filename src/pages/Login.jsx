import { useState, useEffect, useRef } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import * as authApi from '../api/auth'
import api from '../api'
import { Loader2, Wallet, Mail, Lock, User, Eye, EyeOff , KeyRound } from 'lucide-react'
import toast from 'react-hot-toast'

const inputCls = 'auth-input w-full pl-11 pr-4 py-3 rounded-xl text-sm bg-zinc-50 dark:bg-zinc-800 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 placeholder-zinc-500 focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500/40 focus:border-primary-500/40 transition-colors'

export default function Entrar() {
  const { login, user } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // 'login', 'register', 'forgot'
  const [form, setForm] = useState({ nome: '', email: '', senha: '', confirmar: '', convite: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showPwd, setShowPwd] = useState(false)
  const [serverWaking, setServerWaking] = useState(false)
  const wakingTimer = useRef(null)

  // Pré-aquece o backend (Render dorme após inatividade)
  useEffect(() => {
    api.get('/auth/ping').catch(() => {})
  }, [])

  // Mostra aviso de "iniciando servidor" se o login demorar mais de 3s
  useEffect(() => {
    if (loading) {
      wakingTimer.current = setTimeout(() => setServerWaking(true), 3000)
    } else {
      clearTimeout(wakingTimer.current)
      setServerWaking(false)
    }
    return () => clearTimeout(wakingTimer.current)
  }, [loading])

  if (user) return <Navigate to="/" replace />

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }))

  async function handleSubmit(e) {
    e.preventDefault(); setError(''); setLoading(true)
    try {
      if (mode === 'login') {
        const res = await authApi.login(form.email, form.senha)
        login({ nome: res.data.nome, email: res.data.email })
        navigate('/')
      } else if (mode === 'register') {
        const res = await authApi.register(form.nome, form.email, form.senha, form.convite)
        login({ nome: res.data.nome, email: res.data.email })
        navigate('/')
      } else {
        await authApi.forgotPassword(form.email)
        toast.success('Email enviado! Verifique sua caixa de entrada.')
        setMode('login')
      }
    } catch (err) {
      setError(err.response?.data?.mensagem || 'Erro ao processar requisição.')
    } finally {
      setLoading(false)
    }
  }

  const labelCls = 'block text-[10px] font-bold text-zinc-500 mb-2 uppercase tracking-widest'
  const iconCls = 'absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none'

  return (
    <div className="relative min-h-screen flex items-center justify-center px-4 py-10 overflow-hidden bg-zinc-50 dark:bg-zinc-950">

      {/* Brilho decorativo de fundo */}
      <div aria-hidden className="pointer-events-none absolute -top-48 left-1/2 -translate-x-1/2 w-[720px] h-[720px] rounded-full bg-primary-500/10 dark:bg-primary-500/15 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-64 -right-40 w-[520px] h-[520px] rounded-full bg-primary-500/5 dark:bg-primary-500/10 blur-3xl" />

      <div className="relative w-full max-w-md">

        {/* Marca */}
        <div className="text-center mb-8">
          <div className="inline-flex w-14 h-14 bg-primary-500 rounded-2xl items-center justify-center shadow-lg shadow-primary-500/25">
            <Wallet size={26} className="text-white" />
          </div>
          <p className="mt-4 font-display font-extrabold text-3xl tracking-tight text-zinc-900 dark:text-white">
            <span className="text-primary-500">Minhas</span> Finanças
          </p>
          <p className="mt-1.5 text-sm text-zinc-500">Suas finanças, sob controle.</p>
        </div>

        {/* Card */}
        <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-white/5 rounded-3xl p-8 shadow-xl shadow-zinc-900/5 dark:shadow-black/40">

          <div className="mb-7">
            <h1 className="font-sans font-bold text-zinc-900 dark:text-white text-2xl tracking-tight">
              {mode === 'login' ? 'Bem-vindo de volta' : mode === 'register' ? 'Começar agora' : 'Redefinir Senha'}
            </h1>
            <p className="text-zinc-500 text-sm mt-2">
              {mode === 'login' ? 'Entre para acessar seu painel' : mode === 'register' ? 'Crie sua conta gratuita' : 'Informe seu e-mail e enviaremos um link para redefinir sua senha'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {mode === 'register' && (
              <div>
                <label htmlFor="nome" className={labelCls}>Nome Completo</label>
                <div className="relative">
                  <User size={16} className={iconCls} />
                  <input id="nome" type="text" required autoComplete="name" value={form.nome} onChange={set('nome')} placeholder="Seu nome" className={inputCls} />
                </div>
              </div>
            )}
            <div>
              <label htmlFor="email" className={labelCls}>E-mail</label>
              <div className="relative">
                <Mail size={16} className={iconCls} />
                <input id="email" type="email" required autoComplete="email" value={form.email} onChange={set('email')} placeholder="voce@email.com" className={inputCls} />
              </div>
            </div>
            {mode === 'register' && (
              <div>
                <label htmlFor="convite" className={labelCls}>Código de convite</label>
                <div className="relative">
                  <KeyRound size={16} className={iconCls} />
                  <input id="convite" type="text" autoComplete="off" value={form.convite} onChange={set('convite')}
                         placeholder="Se você recebeu um" className={inputCls} />
                </div>
                <p className="text-xs text-zinc-500 mt-1.5">
                  Deixe em branco se ninguém pediu um código a você.
                </p>
              </div>
            )}
            {mode !== 'forgot' && (
              <div>
                <label htmlFor="senha" className={labelCls}>Senha</label>
                <div className="relative">
                  <Lock size={16} className={iconCls} />
                  <input id="senha" type={showPwd ? 'text' : 'password'} required
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={form.senha} onChange={set('senha')} placeholder="••••••••"
                    className={`${inputCls} !pr-12`} />
                  <button type="button" onClick={() => setShowPwd(v => !v)}
                    aria-label={showPwd ? 'Ocultar senha' : 'Mostrar senha'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 transition-colors">
                    {showPwd ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="text-primary-500 dark:text-primary-400 text-xs bg-primary-500/10 border border-primary-500/20 px-4 py-3 rounded-xl">{error}</p>
            )}

            <button type="submit" disabled={loading}
              className="w-full bg-primary-500 hover:bg-primary-600 text-white py-3 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-primary-500/20 disabled:opacity-50 flex items-center justify-center gap-2 mt-2">
              {loading && <Loader2 size={16} className="animate-spin" />}
              {loading
                ? (serverWaking ? 'Iniciando servidor...' : 'Processando...')
                : (mode === 'login' ? 'Entrar' : mode === 'register' ? 'Criar Conta' : 'Enviar link de recuperação')
              }
            </button>
          </form>

          <div className="space-y-4 mt-7">
            {mode === 'login' && (
              <p className="text-center">
                <button
                  type="button"
                  onClick={() => { setMode('forgot'); setError('') }}
                  className="text-zinc-500 hover:text-zinc-900 dark:hover:text-white text-xs transition-colors"
                >
                  Esqueceu sua senha?
                </button>
              </p>
            )}

            <p className="text-center text-zinc-500 text-xs">
              {mode === 'login' ? 'Não tem uma conta? ' : 'Já tem uma conta? '}
              <button
                type="button"
                onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError('') }}
                className="text-primary-500 hover:text-primary-400 font-bold transition-colors"
              >
                {mode === 'login' ? 'Cadastre-se' : 'Entrar'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
