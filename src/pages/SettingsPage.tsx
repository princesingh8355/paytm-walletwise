import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Database,
  LogOut,
  RotateCcw,
  ShieldAlert,
  User,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select } from '@/components/ui/input'
import { Switch } from '@/components/ui/controls'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import type { UserProfile } from '@/types'

export function SettingsPage() {
  const { state, updateUser, updateSettings, resetDemoData, logout } = useWallet()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [name, setName] = React.useState(state.user.name)
  const [email, setEmail] = React.useState(state.user.email)
  const [phone, setPhone] = React.useState(state.user.phone)
  const [city, setCity] = React.useState(state.user.city)
  const [persona, setPersona] = React.useState<UserProfile['persona']>(state.user.persona)
  const [confirmResetOpen, setConfirmResetOpen] = React.useState(false)

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    updateUser({ name: name.trim(), email: email.trim(), phone: phone.trim(), city: city.trim(), persona })
    toast({ title: 'Profile updated', description: 'Saved to local demo storage.', type: 'success' })
  }

  const handleReset = () => {
    resetDemoData()
    setConfirmResetOpen(false)
    toast({
      title: 'Demo data reset',
      description: 'Restored original ₹18,500 simulated wallet state.',
      type: 'info',
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
          Settings &amp; Safety
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Manage profile details, smart alerts, privacy preferences, and demo persistence.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Profile */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-4 w-4 text-[#0070E0]" />
              Profile Information
            </CardTitle>
            <CardDescription>
              Used for personalized greetings and complaint draft signatures.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="set-name">Full Name</Label>
                  <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-persona">User Persona</Label>
                  <Select
                    id="set-persona"
                    value={persona}
                    onChange={(e) => setPersona(e.target.value as UserProfile['persona'])}
                  >
                    <option value="Student">Student</option>
                    <option value="Salaried Professional">Salaried Professional</option>
                    <option value="Freelancer">Freelancer</option>
                    <option value="Family">Family</option>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-email">Email</Label>
                  <Input id="set-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="set-phone">Phone (simulated)</Label>
                  <Input id="set-phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
                </div>
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="set-city">City</Label>
                  <Input id="set-city" value={city} onChange={(e) => setCity(e.target.value)} />
                </div>
              </div>
              <Button type="submit">Save Profile</Button>
            </form>
          </CardContent>
        </Card>

        {/* Notifications */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#0070E0]" />
              Notification Preferences
            </CardTitle>
            <CardDescription>Toggle which smart alerts appear in your header.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              {
                key: 'notifyUpcomingBills' as const,
                title: 'Upcoming bill reminders',
                desc: 'Alert when bills are due within 7 days.',
              },
              {
                key: 'notifyRefundChanges' as const,
                title: 'Refund status changes',
                desc: 'Notify about pending or review-needed refunds.',
              },
              {
                key: 'notifyUnusualSpending' as const,
                title: 'Unusual spending alerts',
                desc: 'Flag duplicate charges or MoM surges.',
              },
              {
                key: 'notifyBudgetLimits' as const,
                title: 'Pocket budget limits',
                desc: 'Warn when virtual pockets exceed 80%.',
              },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-[#0B1F3A]">{item.title}</p>
                  <p className="text-[11px] text-slate-500">{item.desc}</p>
                </div>
                <Switch
                  checked={state.settings[item.key]}
                  onCheckedChange={(val) => {
                    updateSettings({ [item.key]: val })
                    toast({ title: 'Preference updated', type: 'info' })
                  }}
                  label={item.title}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Data & AI Mode */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-4 w-4 text-[#0070E0]" />
              Data Privacy &amp; Storage
            </CardTitle>
            <CardDescription>
              All demo state is persisted locally in your browser via <code>localStorage</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">Hide wallet balances by default</p>
                <p className="text-[11px] text-slate-500">Masks INR figures on the main dashboard.</p>
              </div>
              <Switch
                checked={state.settings.hideBalance}
                onCheckedChange={(val) => updateSettings({ hideBalance: val })}
                label="Hide balances"
              />
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#0B1F3A]">Use optional backend LLM proxy</p>
                <p className="text-[11px] text-slate-500">
                  Attempts <code>/api/assistant</code> when server is configured, else falls back locally.
                </p>
              </div>
              <Switch
                checked={state.settings.aiMode === 'optional-llm'}
                onCheckedChange={(val) =>
                  updateSettings({ aiMode: val ? 'optional-llm' : 'local-rules' })
                }
                label="Toggle optional LLM mode"
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F8FBFF] p-3.5 text-xs text-slate-600">
              <div className="mb-1 flex items-center gap-2 font-bold text-[#002970]">
                PostgreSQL-Ready Architecture
                <Badge variant="default">Future Ready</Badge>
              </div>
              Domain entities (Transactions, Incomes, Bills, RefundCases, SmartPockets) are
              cleanly typed and decoupled behind <code>WalletContext</code> for seamless migration
              to SQLite or PostgreSQL via Express API endpoints.
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button
                id="btn-reset-demo"
                variant="dangerOutline"
                onClick={() => setConfirmResetOpen(true)}
              >
                <RotateCcw className="h-4 w-4" />
                Reset Demo Data
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Financial Safety Notice */}
        <Card className="border-amber-200/80 bg-amber-50/40 lg:col-span-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-[#B45309]">
              <ShieldAlert className="h-4 w-4" />
              Financial Safety &amp; Prototype Disclosure
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed text-slate-700">
            <p>
              <strong>Paytm WalletWise</strong> is an independent hackathon prototype created to
              demonstrate how an AI-powered wallet companion can help users organize spending and
              verify refund records.
            </p>
            <ul className="list-disc space-y-1.5 pl-4">
              <li>Never connects to real bank accounts, UPI PINs, banking passwords, or OTPs.</li>
              <li>Does not initiate real financial transactions or claim to operate an actual Paytm Wallet.</li>
              <li>Never states that an unverified refund is definitely lost or owed without evidence.</li>
              <li>Does not provide guaranteed investment or financial advice.</li>
              <li>
                Production deployment would require official Paytm integrations, RBI authorization,
                and regulated banking partner approvals.
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Dialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset Demo Data?"
        description="This replaces your current transactions, pockets, bills, and refund cases with the default ₹18,500 hackathon demo dataset."
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" onClick={() => setConfirmResetOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleReset}>
            Yes, Reset Demo Data
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
