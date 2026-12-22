import * as React from 'react'
import {
  Calculator,
  CalendarClock,
  CheckCircle2,
  Info,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select } from '@/components/ui/input'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import { calculateWalletSummary } from '@/lib/insightsEngine'
import { daysFromToday, formatDate, formatINR, formatShortINR, toISODate } from '@/lib/utils'
import { ALL_CATEGORIES, type TransactionCategory } from '@/types'

export function SafeToSpendPage() {
  const { state, addBill, toggleBillPaid, deleteBill, updateSettings } = useWallet()
  const { toast } = useToast()

  const [daysWindow, setDaysWindow] = React.useState<7 | 15 | 30>(30)
  const [billModalOpen, setBillModalOpen] = React.useState(false)
  const [title, setTitle] = React.useState('')
  const [provider, setProvider] = React.useState('')
  const [amount, setAmount] = React.useState('')
  const [dueDate, setDueDate] = React.useState(toISODate(new Date()))
  const [category, setCategory] = React.useState<TransactionCategory>('Bills')

  const summary = React.useMemo(
    () =>
      calculateWalletSummary(
        state.transactions,
        state.incomes,
        state.bills,
        state.pockets,
        state.settings.emergencyReserveOverride,
        state.settings.plannedExtraCommitments,
        daysWindow,
      ),
    [state, daysWindow],
  )

  const chartData = [
    { name: 'Available', amount: summary.walletBalance, color: '#002970' },
    { name: 'Bills Due', amount: summary.upcomingBillsTotal, color: '#D97706' },
    { name: 'Reserve', amount: summary.emergencyReserve, color: '#0F9D58' },
    { name: 'Planned', amount: summary.plannedExtraCommitments, color: '#64748B' },
    { name: 'Safe to Spend', amount: summary.safeToSpend, color: '#0070E0' },
  ]

  const handleAddBill = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(amount)
    if (!title.trim() || !Number.isFinite(num) || num <= 0) return
    addBill({
      title: title.trim(),
      provider: provider.trim() || title.trim(),
      amount: Math.round(num),
      dueDate,
      category,
      isPaid: false,
    })
    toast({
      title: 'Upcoming bill added',
      description: `${title.trim()} (${formatINR(num)}) included in Safe-to-Spend.`,
      type: 'success',
    })
    setBillModalOpen(false)
    setTitle('')
    setProvider('')
    setAmount('')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            AI Safe-to-Spend Predictor
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            See how much you can reasonably spend without dipping into bills or reserves.
          </p>
        </div>

        {/* Date Window Selector */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
          {([7, 15, 30] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDaysWindow(d)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold transition-all ${
                daysWindow === d
                  ? 'bg-[#0070E0] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              Next {d} days
            </button>
          ))}
        </div>
      </div>

      {/* Hero Recommendation Card */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-3xl bg-[#002970] p-6 text-white shadow-lg sm:p-8 lg:col-span-7">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-sky-200">
            <Calculator className="h-4 w-4 text-[#5FD3FF]" />
            Recommended Safe-to-Spend ({daysWindow}-Day Horizon)
          </div>
          <p className="mt-3 font-display text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
            {formatINR(summary.safeToSpend)}
          </p>
          <p className="mt-4 max-w-2xl rounded-2xl border border-white/15 bg-white/10 p-4 text-sm leading-relaxed text-sky-100">
            Your wallet has <strong className="text-white">{formatINR(summary.walletBalance)}</strong>.
            You have <strong className="text-white">{formatINR(summary.upcomingBillsTotal)}</strong> in
            upcoming bills for the next {daysWindow} days
            {summary.plannedExtraCommitments > 0
              ? `, ${formatINR(summary.plannedExtraCommitments)} in additional planned commitments,`
              : ''}{' '}
            and <strong className="text-white">{formatINR(summary.emergencyReserve)}</strong> reserved
            for emergencies. Your suggested safe-to-spend amount is{' '}
            <strong className="text-[#5FD3FF]">{formatINR(summary.safeToSpend)}</strong>.
          </p>

          <p className="mt-4 flex items-center gap-1.5 text-[11px] text-sky-200/80">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Estimate only — not guaranteed financial advice. Virtual pocket tags are not double-counted.
          </p>
        </div>

        {/* Formula & Adjustable Parameters */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Formula Breakdown</CardTitle>
            <CardDescription>
              Safe-to-Spend = Balance − Bills − Commitments − Reserve
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">Current Available Balance</span>
              <span className="font-bold text-[#0B1F3A] tabular-nums">
                {formatINR(summary.walletBalance)}
              </span>
            </div>
            <div className="flex items-center justify-between py-1">
              <span className="text-slate-600">− Upcoming Bills ({daysWindow}d)</span>
              <span className="font-bold text-[#D97706] tabular-nums">
                −{formatINR(summary.upcomingBillsTotal)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 py-1">
              <Label htmlFor="extra-commit" className="text-sm font-normal text-slate-600">
                − Planned Extra Commitments
              </Label>
              <Input
                id="extra-commit"
                type="number"
                min="0"
                step="100"
                value={state.settings.plannedExtraCommitments}
                onChange={(e) =>
                  updateSettings({
                    plannedExtraCommitments: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-8 w-28 text-right font-semibold tabular-nums"
              />
            </div>
            <div className="flex items-center justify-between gap-3 py-1">
              <Label htmlFor="emg-reserve" className="text-sm font-normal text-slate-600">
                − Emergency Reserve
              </Label>
              <Input
                id="emg-reserve"
                type="number"
                min="0"
                step="500"
                value={summary.emergencyReserve}
                onChange={(e) =>
                  updateSettings({
                    emergencyReserveOverride: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-8 w-28 text-right font-semibold tabular-nums"
              />
            </div>
            <div className="flex items-center justify-between border-t border-slate-200 pt-3">
              <span className="font-bold text-[#002970]">= Safe-to-Spend</span>
              <span className="font-display text-xl font-extrabold text-[#0070E0] tabular-nums">
                {formatINR(summary.safeToSpend)}
              </span>
            </div>
            <p className="rounded-xl bg-[#E7F6EE] p-2.5 text-[11px] font-medium text-[#0B7A43]">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
              Non-emergency pockets ({formatINR(summary.nonEmergencyAllocated)}) are virtual planning tags and are NOT subtracted twice.
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Chart + Upcoming Bills Manager */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Allocation Visual</CardTitle>
            <CardDescription>How your balance breaks down over the next {daysWindow} days.</CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#475569' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatShortINR} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown) => formatINR(Number(value))}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="amount" radius={[8, 8, 0, 0]} maxBarSize={36}>
                  {chartData.map((d) => (
                    <Cell key={d.name} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-4 w-4 text-[#D97706]" />
                Upcoming Bills ({state.bills.length})
              </CardTitle>
              <CardDescription>
                Mark bills paid or add new scheduled commitments to recalculate instantly.
              </CardDescription>
            </div>
            <Button size="sm" onClick={() => setBillModalOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Bill
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {state.bills
              .slice()
              .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
              .map((bill) => {
                const days = daysFromToday(bill.dueDate)
                const inWindow = !bill.isPaid && days <= daysWindow
                return (
                  <div
                    key={bill.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 transition-colors sm:flex-row sm:flex-nowrap sm:items-center ${
                      bill.isPaid
                        ? 'border-emerald-200/70 bg-emerald-50/40'
                        : inWindow
                          ? 'border-amber-200 bg-amber-50/40'
                          : 'border-slate-100 bg-white'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-bold ${bill.isPaid ? 'line-through text-slate-400' : 'text-[#0B1F3A]'}`}>
                          {bill.title}
                        </p>
                        {bill.isPaid ? (
                          <Badge variant="success">Paid</Badge>
                        ) : inWindow ? (
                          <Badge variant="warning">
                            Due in {Math.max(0, days)}d
                          </Badge>
                        ) : (
                          <Badge variant="neutral">Later ({days}d)</Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {bill.provider} • Due {formatDate(bill.dueDate)} • {bill.category}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2.5">
                      <span className="font-display text-base font-bold text-[#0B1F3A] tabular-nums">
                        {formatINR(bill.amount)}
                      </span>
                      <Button
                        size="sm"
                        variant={bill.isPaid ? 'outline' : 'secondary'}
                        onClick={() => {
                          toggleBillPaid(bill.id)
                          toast({
                            title: bill.isPaid ? 'Marked unpaid' : 'Bill marked paid',
                            description: 'Safe-to-Spend updated.',
                            type: 'success',
                          })
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {bill.isPaid ? 'Undo' : 'Mark Paid'}
                      </Button>
                      <button
                        type="button"
                        onClick={() => {
                          deleteBill(bill.id)
                          toast({ title: 'Bill removed', type: 'info' })
                        }}
                        aria-label={`Delete ${bill.title}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                )
              })}
          </CardContent>
        </Card>
      </section>

      <Dialog
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title="Add Upcoming Bill"
        description="Scheduled bills within the selected horizon are subtracted from Safe-to-Spend."
      >
        <form onSubmit={handleAddBill} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="b-title">Bill Title *</Label>
            <Input
              id="b-title"
              placeholder="e.g., Internet Bill, Rent"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="b-provider">Provider</Label>
              <Input
                id="b-provider"
                placeholder="e.g., Airtel"
                value={provider}
                onChange={(e) => setProvider(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-amt">Amount (₹) *</Label>
              <Input
                id="b-amt"
                type="number"
                min="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-due">Due Date</Label>
              <Input
                id="b-due"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="b-cat">Category</Label>
              <Select
                id="b-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as TransactionCategory)}
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setBillModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Bill</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
