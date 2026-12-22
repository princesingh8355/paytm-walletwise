import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  WalletCards,
} from 'lucide-react'
import { BrandMark } from '@/components/BrandMark'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Input, Label } from '@/components/ui/input'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'

type AuthMode = 'login' | 'register' | 'forgot'

export function LoginPage() {
  const { loginDemo, loginWithEmail } = useWallet()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [mode, setMode] = React.useState<AuthMode>('login')
  const [name, setName] = React.useState('')
  const [email, setEmail] = React.useState('aarav.sharma@walletwise.demo')
  const [password, setPassword] = React.useState('demo1234')
  const [error, setError] = React.useState('')

  const handleDemoLogin = () => {
    loginDemo()
    toast({
      title: 'Welcome to Paytm WalletWise!',
      description: 'Loaded simulated demo wallet with ₹18,500 balance and 40+ records.',
      type: 'success',
    })
    navigate('/')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (mode === 'forgot') {
      toast({
        title: 'Demo reset notice',
        description: `Simulated password reset link noted for ${email}. Use Demo Login to explore immediately.`,
        type: 'info',
      })
      setMode('login')
      return
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters (demo mode).')
      return
    }
    if (mode === 'register' && !name.trim()) {
      setError('Please enter your full name.')
      return
    }
    loginWithEmail(email, mode === 'register' ? name : undefined)
    toast({
      title: mode === 'register' ? 'Demo account created' : 'Signed in successfully',
      description: 'Exploring Paytm WalletWise with simulated financial data.',
      type: 'success',
    })
    navigate('/')
  }

  return (
    <div className="min-h-screen bg-[#F4F8FC]">
      <div className="grid min-h-screen lg:grid-cols-12">
        {/* Left Value Proposition Panel */}
        <section className="relative flex flex-col justify-between overflow-hidden bg-[#002970] px-6 py-10 text-white sm:px-10 lg:col-span-6 lg:px-14 lg:py-12">
          <div className="relative z-10">
            <BrandMark dark />
          </div>

          <div className="relative z-10 my-10 max-w-xl">
            <Badge className="mb-5 border border-sky-400/30 bg-white/10 text-sky-100">
              AI-Powered Smart Wallet • Independent Demo
            </Badge>
            <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[42px]">
              Your money. Your control. Your AI companion.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-sky-100/85 sm:text-base">
              Transform everyday digital payments into clarity. Track refunds with our AI
              Refund &amp; Payment Guardian, organize budgets into virtual pockets, and
              know exactly how much is safe to spend before the month ends.
            </p>

            <div className="mt-8 grid gap-3.5 sm:grid-cols-2">
              {[
                {
                  icon: ShieldCheck,
                  title: 'AI Refund Guardian',
                  desc: 'Matches payments, flags duplicates, and drafts complaints.',
                },
                {
                  icon: WalletCards,
                  title: 'Smart Money Pockets',
                  desc: 'Virtual budgeting allocations with live progress bars.',
                },
                {
                  icon: Sparkles,
                  title: 'Safe-to-Spend AI',
                  desc: 'Accounts for upcoming bills & emergency reserves.',
                },
                {
                  icon: CheckCircle2,
                  title: '100% Local & Safe',
                  desc: 'Simulated INR data. No real OTPs, banks, or API keys.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-4"
                >
                  <item.icon className="h-5 w-5 text-[#5FD3FF]" />
                  <h2 className="mt-2.5 text-sm font-bold text-white">{item.title}</h2>
                  <p className="mt-1 text-xs leading-relaxed text-sky-100/75">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs leading-relaxed text-sky-200/70">
            Independent hackathon prototype. Not an officially launched Paytm product.
            All balances and transactions are simulated locally for demonstration.
          </p>
        </section>

        {/* Right Auth Card */}
        <section className="flex items-center justify-center px-6 py-10 sm:px-10 lg:col-span-6">
          <div className="w-full max-w-md rounded-3xl border border-slate-200/90 bg-white p-7 card-shadow sm:p-9">
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 border border-amber-200/80">
                DEMO ACCESS • NO OTP REQUIRED
              </div>
              <h2 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
                {mode === 'login' && 'Welcome back'}
                {mode === 'register' && 'Create demo account'}
                {mode === 'forgot' && 'Reset password (demo)'}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {mode === 'login' && 'Sign in or launch the preloaded hackathon demo in one click.'}
                {mode === 'register' && 'No banking credentials needed — uses local simulated INR data.'}
                {mode === 'forgot' && 'Enter your email for a simulated password reset confirmation.'}
              </p>
            </div>

            {mode === 'login' && (
              <div className="mb-6">
                <Button
                  id="demo-login-btn"
                  type="button"
                  size="lg"
                  className="w-full justify-between bg-[#0070E0] hover:bg-[#0058B3]"
                  onClick={handleDemoLogin}
                >
                  <span className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#A6E8FF]" />
                    Continue with Demo Account
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Or sign in with email
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
                  {error}
                </div>
              )}

              {mode === 'register' && (
                <div className="space-y-1.5">
                  <Label htmlFor="auth-name">Full Name</Label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      id="auth-name"
                      placeholder="e.g., Priya Nair"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="auth-email">Email Address</Label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                  <Input
                    id="auth-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                  />
                </div>
              </div>

              {mode !== 'forgot' && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="auth-password">Password</Label>
                    {mode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setError('')
                          setMode('forgot')
                        }}
                        className="text-xs font-semibold text-[#0070E0] hover:underline"
                      >
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <Input
                      id="auth-password"
                      type="password"
                      placeholder="Enter any 4+ chars (demo)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                </div>
              )}

              <Button type="submit" variant={mode === 'login' ? 'navy' : 'default'} size="lg" className="w-full">
                {mode === 'login' && 'Log in'}
                {mode === 'register' && 'Create Demo Account'}
                {mode === 'forgot' && 'Send Demo Reset Note'}
              </Button>
            </form>

            <div className="mt-6 text-center text-xs text-slate-500">
              {mode === 'login' ? (
                <>
                  New to WalletWise?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setError('')
                      setMode('register')
                    }}
                    className="font-semibold text-[#0070E0] hover:underline"
                  >
                    Create account
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setError('')
                    setMode('login')
                  }}
                  className="font-semibold text-[#0070E0] hover:underline"
                >
                  ← Back to login
                </button>
              )}
            </div>

            <div className="mt-6 rounded-xl bg-[#F4F8FC] p-3 text-center text-[11px] text-slate-500">
              Demo credentials: <span className="font-semibold text-[#0B1F3A]">aarav.sharma@walletwise.demo</span> / <span className="font-semibold text-[#0B1F3A]">demo1234</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
