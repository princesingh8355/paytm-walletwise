import * as React from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Eye,
  EyeOff,
  Plus,
  ShieldAlert,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
  WalletCards,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { StatusBadge } from '@/components/StatusBadge'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import {
  calculateWalletSummary,
  generateAIInsights,
  getCategoryTotals,
  getMonthlySeries,
  getMonthTransactions,
  getWeeklySpendingSeries,
} from '@/lib/insightsEngine'
import { CATEGORY_COLORS } from '@/lib/categorizer'
import {
  formatDateShort,
  formatINR,
  formatShortINR,
  getCurrentMonthKey,
} from '@/lib/utils'
import type { TransactionCategory } from '@/types'

export function DashboardPage() {
  const { state, addDemoMoney, toggleHideBalance } = useWallet()
  const { toast } = useToast()
  const navigate = useNavigate()

  const [addMoneyOpen, setAddMoneyOpen] = React.useState(false)
  const [demoAmount, setDemoAmount] = React.useState('2000')
  const [demoSource, setDemoSource] = React.useState('Simulated Top-up')

  const hidden = state.settings.hideBalance
  const displayMoney = (val: number) => (hidden ? '₹ •••••' : formatINR(val))

  const summary = React.useMemo(
    () =>
      calculateWalletSummary(
        state.transactions,
        state.incomes,
        state.bills,
        state.pockets,
        state.settings.emergencyReserveOverride,
        state.settings.plannedExtraCommitments,
        30,
      ),
    [state],
  )

  const monthlySeries = React.useMemo(
    () => getMonthlySeries(state.transactions, state.incomes),
    [state.transactions, state.incomes],
  )

  const weeklySeries = React.useMemo(
    () => getWeeklySpendingSeries(state.transactions),
    [state.transactions],
  )

  const categoryData = React.useMemo(() => {
    const totals = getCategoryTotals(
      getMonthTransactions(state.transactions, getCurrentMonthKey()),
    )
    return (Object.entries(totals) as [TransactionCategory, number][])
      .filter(([, val]) => val > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name,
        value,
        color: CATEGORY_COLORS[name],
      }))
  }, [state.transactions])

  const insights = React.useMemo(
    () =>
      generateAIInsights(
        state.transactions,
        state.incomes,
        state.bills,
        state.pockets,
        state.refundCases,
      ),
    [state.transactions, state.incomes, state.bills, state.pockets, state.refundCases],
  )

  const refundAlerts = React.useMemo(
    () =>
      state.refundCases
        .filter((r) => r.status !== 'Refund Received')
        .slice(0, 3),
    [state.refundCases],
  )

  const recentTx = React.useMemo(
    () =>
      [...state.transactions]
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 6),
    [state.transactions],
  )

  const handleAddDemoMoney = (e: React.FormEvent) => {
    e.preventDefault()
    const num = Number(demoAmount)
    if (!Number.isFinite(num) || num <= 0) return
    addDemoMoney(num, demoSource.trim() || 'Demo Wallet Top-up')
    toast({
      title: `Added ${formatINR(num)} demo money`,
      description: 'Simulated balance and monthly income updated.',
      type: 'success',
    })
    setAddMoneyOpen(false)
    setDemoAmount('2000')
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Welcome & Primary Wallet Card */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="relative overflow-hidden rounded-3xl bg-[#002970] p-6 text-white shadow-xl shadow-[#002970]/10 sm:p-7 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-sky-200">
                Good to see you back
              </p>
              <h1 className="mt-1 font-display text-2xl font-extrabold sm:text-3xl">
                Welcome, {state.user.name.split(' ')[0]}
              </h1>
            </div>
            <button
              type="button"
              onClick={toggleHideBalance}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              {hidden ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              {hidden ? 'Show' : 'Hide'} Balance
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="flex items-center gap-1.5 text-xs font-medium text-sky-200">
                <Wallet className="h-3.5 w-3.5" />
                Total Simulated Wallet Balance
              </p>
              <p className="mt-1.5 font-display text-4xl font-extrabold tracking-tight tabular-nums sm:text-5xl">
                {displayMoney(summary.walletBalance)}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3">
              <p className="text-[11px] font-medium text-sky-200">Safe-to-Spend (30d)</p>
              <p className="mt-0.5 text-xl font-extrabold text-[#5FD3FF] tabular-nums">
                {displayMoney(summary.safeToSpend)}
              </p>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-2.5">
            <Button
              id="btn-add-demo-money"
              className="bg-[#0070E0] text-white hover:bg-[#0082FF]"
              onClick={() => setAddMoneyOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add Demo Money
            </Button>
            <Button
              className="border border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => navigate('/spending')}
            >
              View Transactions
            </Button>
            <Button
              className="border border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => navigate('/refund-guardian')}
            >
              <ShieldAlert className="h-4 w-4" />
              Track Refund
            </Button>
            <Button
              className="border border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => navigate('/pockets')}
            >
              <WalletCards className="h-4 w-4" />
              Manage Pockets
            </Button>
          </div>
        </div>

        {/* Summary KPI Grid */}
        <div className="grid grid-cols-2 gap-4 lg:col-span-5">
          <Card className="p-5 card-shadow-hover">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Monthly Income</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E7F6EE] text-[#0F9D58]">
                <TrendingUp className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
              {displayMoney(summary.monthlyIncome)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {state.incomes.length} simulated credits
            </p>
          </Card>

          <Card className="p-5 card-shadow-hover">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Monthly Spending</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEE2E2] text-[#DC2626]">
                <TrendingDown className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
              {displayMoney(summary.monthlySpending)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Net of refund credits
            </p>
          </Card>

          <Card className="p-5 card-shadow-hover">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Smart Pockets</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF4FC] text-[#0070E0]">
                <WalletCards className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
              {displayMoney(summary.totalAllocatedPockets)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {state.pockets.length} virtual budgets
            </p>
          </Card>

          <Card className="p-5 card-shadow-hover">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">Upcoming Bills</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
                <CalendarClock className="h-4 w-4" />
              </span>
            </div>
            <p className="mt-3 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
              {displayMoney(summary.upcomingBillsTotal)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {summary.unpaidUpcomingBills.length} unpaid in 30d
            </p>
          </Card>
        </div>
      </section>

      {/* AI Insights + Refund Alerts */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#0070E0]" />
                AI Financial Insights
              </CardTitle>
              <CardDescription>
                Generated live from your transactions, bills, and refund records.
              </CardDescription>
            </div>
            <Badge variant="default">Live Analysis</Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.slice(0, 4).map((ins) => (
              <div
                key={ins.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-[#F8FBFF] p-3.5 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#0B1F3A]">{ins.title}</span>
                    {ins.metric && (
                      <Badge
                        variant={
                          ins.severity === 'alert'
                            ? 'danger'
                            : ins.severity === 'warning'
                              ? 'warning'
                              : ins.severity === 'positive'
                                ? 'success'
                                : 'default'
                        }
                      >
                        {ins.metric}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {ins.message}
                  </p>
                </div>
                {ins.actionPath && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => navigate(ins.actionPath!)}
                    className="shrink-0"
                  >
                    {ins.actionLabel}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
                Refund Alerts
              </CardTitle>
              <CardDescription>
                Open cases monitored by Refund Guardian.
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => navigate('/refund-guardian')}
              className="text-[#0070E0]"
            >
              Open All
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {refundAlerts.length === 0 ? (
              <div className="rounded-xl bg-[#E7F6EE] p-4 text-center text-xs font-medium text-[#0B7A43]">
                No pending refund alerts. Everything looks verified!
              </div>
            ) : (
              refundAlerts.map((rc) => (
                <div
                  key={rc.id}
                  onClick={() => navigate('/refund-guardian')}
                  className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-white p-3.5 transition-colors hover:border-[#0070E0]/30 hover:bg-[#F8FBFF]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-[#D97706]">
                      <AlertTriangle className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#0B1F3A]">
                        {rc.merchant}
                      </p>
                      <p className="truncate text-[11px] text-slate-500">
                        {rc.transactionId} • Expected {formatDateShort(rc.expectedRefundDate)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#0B1F3A] tabular-nums">
                      {displayMoney(rc.expectedRefundAmount)}
                    </p>
                    <div className="mt-1">
                      <StatusBadge status={rc.status} />
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </section>

      {/* Financial Charts */}
      <section className="grid gap-5 lg:grid-cols-3">
        {/* Weekly Spending */}
        <Card>
          <CardHeader>
            <CardTitle>Weekly Spending</CardTitle>
            <CardDescription>Daily debit totals over the past 7 days.</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklySeries} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatShortINR} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown) => [formatINR(Number(value)), 'Spent']}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="amount" fill="#0070E0" radius={[8, 8, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Monthly Income vs Expenses */}
        <Card>
          <CardHeader>
            <CardTitle>Income vs Expenses</CardTitle>
            <CardDescription>3-month cashflow comparison (INR).</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlySeries} margin={{ top: 8, right: 4, left: -14, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatShortINR} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatINR(Number(value)),
                    name === 'income' ? 'Income' : 'Expenses',
                  ]}
                  contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                />
                <Bar dataKey="income" fill="#0F9D58" radius={[6, 6, 0, 0]} maxBarSize={24} />
                <Bar dataKey="expenses" fill="#002970" radius={[6, 6, 0, 0]} maxBarSize={24} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Spending by Category */}
        <Card>
          <CardHeader>
            <CardTitle>Spending by Category</CardTitle>
            <CardDescription>Current month distribution across categories.</CardDescription>
          </CardHeader>
          <CardContent className="flex h-64 flex-col">
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={44}
                    outerRadius={72}
                    paddingAngle={2}
                  >
                    {categoryData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: unknown) => formatINR(Number(value))}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-x-3 gap-y-1 overflow-hidden text-[11px]">
              {categoryData.slice(0, 6).map((c) => (
                <div key={c.name} className="flex items-center justify-between gap-1">
                  <span className="flex min-w-0 items-center gap-1.5 text-slate-600">
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: c.color }}
                    />
                    <span className="truncate">{c.name}</span>
                  </span>
                  <span className="font-semibold text-[#0B1F3A] tabular-nums">
                    {formatShortINR(c.value)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>Recent Transactions</CardTitle>
            <CardDescription>Latest simulated wallet and refund entries.</CardDescription>
          </div>
          <Button size="sm" variant="secondary" onClick={() => navigate('/spending')}>
            View All ({state.transactions.length})
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">Merchant</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentTx.map((tx) => {
                  const isCredit = tx.type === 'refund_credit'
                  return (
                    <tr key={tx.id} className="transition-colors hover:bg-[#F8FBFF]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              isCredit
                                ? 'bg-[#E7F6EE] text-[#0F9D58]'
                                : 'bg-[#EBF4FC] text-[#0070E0]'
                            }`}
                          >
                            {isCredit ? (
                              <ArrowDownLeft className="h-4 w-4" />
                            ) : (
                              <ArrowUpRight className="h-4 w-4" />
                            )}
                          </span>
                          <div>
                            <p className="font-semibold text-[#0B1F3A]">{tx.merchant}</p>
                            <p className="text-[11px] text-slate-500">{tx.description}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge variant="neutral">{tx.category}</Badge>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                        {formatDateShort(tx.date)}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-bold tabular-nums whitespace-nowrap ${
                          isCredit
                            ? 'text-[#0F9D58]'
                            : tx.status === 'Failed'
                              ? 'text-slate-400 line-through'
                              : 'text-[#0B1F3A]'
                        }`}
                      >
                        {isCredit ? '+' : '-'}
                        {displayMoney(tx.amount)}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Add Demo Money Modal */}
      <Dialog
        open={addMoneyOpen}
        onClose={() => setAddMoneyOpen(false)}
        title="Add Demo Money"
        description="Adds a simulated income entry to your local demo wallet. No real funds are transferred."
      >
        <form onSubmit={handleAddDemoMoney} className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {[500, 1000, 2000, 5000].map((preset) => (
              <Button
                key={preset}
                type="button"
                size="sm"
                variant={Number(demoAmount) === preset ? 'default' : 'outline'}
                onClick={() => setDemoAmount(String(preset))}
              >
                +{formatINR(preset)}
              </Button>
            ))}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="demo-amt">Amount (₹)</Label>
            <Input
              id="demo-amt"
              type="number"
              min="1"
              value={demoAmount}
              onChange={(e) => setDemoAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="demo-src">Source Label</Label>
            <Input
              id="demo-src"
              value={demoSource}
              onChange={(e) => setDemoSource(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setAddMoneyOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Simulated Funds</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
