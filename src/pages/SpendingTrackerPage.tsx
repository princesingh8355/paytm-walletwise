import * as React from 'react'
import {
  ArrowDownUp,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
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
import { Input, Select } from '@/components/ui/input'
import { StatusBadge } from '@/components/StatusBadge'
import { TransactionModal } from '@/components/TransactionModal'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import {
  calculateNetSpending,
  generateAIInsights,
  getCategoryTotals,
  getMonthTransactions,
} from '@/lib/insightsEngine'
import { CATEGORY_COLORS } from '@/lib/categorizer'
import {
  formatDate,
  formatINR,
  formatShortINR,
  getCurrentMonthKey,
  getMonthLabel,
  getRelativeMonthKey,
} from '@/lib/utils'
import { ALL_CATEGORIES, type Transaction, type TransactionCategory } from '@/types'

export function SpendingTrackerPage() {
  const { state, deleteTransaction } = useWallet()
  const { toast } = useToast()

  const [modalOpen, setModalOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<Transaction | null>(null)
  const [search, setSearch] = React.useState('')
  const [categoryFilter, setCategoryFilter] = React.useState<string>('ALL')
  const [monthFilter, setMonthFilter] = React.useState<string>(getCurrentMonthKey())
  const [sortBy, setSortBy] = React.useState<'date-desc' | 'amount-desc' | 'amount-asc'>('date-desc')

  const monthOptions = [
    { key: 'ALL', label: 'All 3 Months' },
    { key: getCurrentMonthKey(), label: `${getMonthLabel(getCurrentMonthKey())} (Current)` },
    { key: getRelativeMonthKey(-1), label: getMonthLabel(getRelativeMonthKey(-1)) },
    { key: getRelativeMonthKey(-2), label: getMonthLabel(getRelativeMonthKey(-2)) },
  ]

  const curMonthKey = getCurrentMonthKey()
  const prevMonthKey = getRelativeMonthKey(-1)

  const curTx = React.useMemo(
    () => getMonthTransactions(state.transactions, curMonthKey),
    [state.transactions, curMonthKey],
  )
  const prevTx = React.useMemo(
    () => getMonthTransactions(state.transactions, prevMonthKey),
    [state.transactions, prevMonthKey],
  )

  const curSpend = calculateNetSpending(curTx)
  const prevSpend = calculateNetSpending(prevTx)
  const daysElapsed = Math.max(1, new Date().getDate())
  const dailyAvg = Math.round(curSpend / daysElapsed)
  const momPct = prevSpend > 0 ? Math.round(((curSpend - prevSpend) / prevSpend) * 100) : 0

  const categoryChart = React.useMemo(() => {
    const scope =
      monthFilter === 'ALL'
        ? state.transactions
        : getMonthTransactions(state.transactions, monthFilter)
    const totals = getCategoryTotals(scope)
    return (Object.entries(totals) as [TransactionCategory, number][])
      .filter(([, v]) => v > 0)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({ name, amount, color: CATEGORY_COLORS[name] }))
  }, [state.transactions, monthFilter])

  const highestCat = categoryChart[0]

  const insights = React.useMemo(
    () =>
      generateAIInsights(
        state.transactions,
        state.incomes,
        state.bills,
        state.pockets,
        state.refundCases,
      ),
    [state],
  )

  const filteredTransactions = React.useMemo(() => {
    const q = search.trim().toLowerCase()
    const list = state.transactions.filter((tx) => {
      if (monthFilter !== 'ALL' && !tx.date.startsWith(monthFilter)) return false
      if (categoryFilter !== 'ALL' && tx.category !== categoryFilter) return false
      if (q) {
        const hay = `${tx.merchant} ${tx.description} ${tx.id} ${tx.category}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return list.sort((a, b) => {
      if (sortBy === 'amount-desc') return b.amount - a.amount
      if (sortBy === 'amount-asc') return a.amount - b.amount
      return b.date.localeCompare(a.date)
    })
  }, [state.transactions, search, categoryFilter, monthFilter, sortBy])

  const handleDelete = (tx: Transaction) => {
    deleteTransaction(tx.id)
    toast({
      title: 'Transaction deleted',
      description: `Removed ${tx.merchant} (${formatINR(tx.amount)}). Totals updated.`,
      type: 'info',
    })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            AI Spending Tracker
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Auto-categorized expense tracking, month-over-month comparison, and smart alerts.
          </p>
        </div>
        <Button
          id="btn-add-transaction"
          onClick={() => {
            setEditing(null)
            setModalOpen(true)
          }}
        >
          <Plus className="h-4 w-4" />
          Add Transaction
        </Button>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">This Month Spending</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
            {formatINR(curSpend)}
          </p>
          <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-slate-500">
            {momPct <= 0 ? (
              <TrendingDown className="h-3.5 w-3.5 text-[#0F9D58]" />
            ) : (
              <TrendingUp className="h-3.5 w-3.5 text-[#D97706]" />
            )}
            {momPct > 0 ? '+' : ''}
            {momPct}% vs last month ({formatShortINR(prevSpend)})
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Avg. Daily Spending</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
            {formatINR(dailyAvg)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Across {daysElapsed} day(s) this month
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Highest Category</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#002970]">
            {highestCat?.name ?? '—'}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {highestCat ? formatINR(highestCat.amount) : 'No expenses recorded'}
          </p>
        </Card>

        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Filtered Total</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0070E0] tabular-nums">
            {formatINR(calculateNetSpending(filteredTransactions))}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            {filteredTransactions.length} matching record(s)
          </p>
        </Card>
      </section>

      {/* Chart & AI Insights */}
      <section className="grid gap-5 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>
              Updates dynamically when you add, edit, or delete transactions.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {categoryChart.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No spending records for this period.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={categoryChart}
                  layout="vertical"
                  margin={{ top: 4, right: 20, left: 20, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E2E8F0" />
                  <XAxis type="number" tickFormatter={formatShortINR} tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={88} tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    formatter={(value: unknown) => [formatINR(Number(value)), 'Spent']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #E2E8F0', fontSize: 12 }}
                  />
                  <Bar dataKey="amount" radius={[0, 8, 8, 0]} maxBarSize={24}>
                    {categoryChart.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[#0070E0]" />
              AI Spending Insights
            </CardTitle>
            <CardDescription>
              Unusual patterns, category surges, and budget reminders.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {insights.map((ins) => (
              <div
                key={ins.id}
                className="rounded-xl border border-slate-100 bg-[#F8FBFF] p-3.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-[#0B1F3A]">{ins.title}</p>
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
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{ins.message}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>

      {/* Filters & Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>All Transactions</CardTitle>
              <CardDescription>
                Try typing Swiggy, Uber, Apollo, or Amazon when adding — AI auto-categorizes it.
              </CardDescription>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:flex lg:items-center">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search merchant or ID..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9 lg:w-52"
                />
              </div>
              <Select
                value={monthFilter}
                onChange={(e) => setMonthFilter(e.target.value)}
                className="lg:w-44"
              >
                {monthOptions.map((m) => (
                  <option key={m.key} value={m.key}>
                    {m.label}
                  </option>
                ))}
              </Select>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="lg:w-40"
              >
                <option value="ALL">All Categories</option>
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'date-desc' | 'amount-desc' | 'amount-asc')
                }
                className="lg:w-40"
              >
                <option value="date-desc">Newest First</option>
                <option value="amount-desc">Highest Amount</option>
                <option value="amount-asc">Lowest Amount</option>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filteredTransactions.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
              <ArrowDownUp className="h-8 w-8 text-slate-300" />
              <p className="text-sm font-semibold text-slate-600">No transactions match your filters</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setSearch('')
                  setCategoryFilter('ALL')
                  setMonthFilter('ALL')
                }}
              >
                Clear Filters
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-y border-slate-100 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">Transaction</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Method</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx) => {
                    const isCredit = tx.type === 'refund_credit'
                    return (
                      <tr key={tx.id} className="transition-colors hover:bg-[#F8FBFF]">
                        <td className="px-5 py-3">
                          <p className="font-semibold text-[#0B1F3A]">{tx.merchant}</p>
                          <p className="text-[11px] text-slate-500">
                            {tx.description} • <span className="font-mono">{tx.id}</span>
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="neutral">{tx.category}</Badge>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(tx.date)}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                          {tx.paymentMethod}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={tx.status} />
                        </td>
                        <td
                          className={`px-4 py-3 text-right font-bold tabular-nums whitespace-nowrap ${
                            isCredit
                              ? 'text-[#0F9D58]'
                              : tx.status === 'Failed'
                                ? 'text-slate-400 line-through'
                                : 'text-[#0B1F3A]'
                          }`}
                        >
                          {isCredit ? '+' : '-'}
                          {formatINR(tx.amount)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label={`Edit ${tx.merchant}`}
                              onClick={() => {
                                setEditing(tx)
                                setModalOpen(true)
                              }}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0070E0]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${tx.merchant}`}
                              onClick={() => handleDelete(tx)}
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editing={editing}
      />
    </div>
  )
}
