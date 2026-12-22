import type {
  AIInsight,
  AppNotification,
  IncomeRecord,
  MerchantOffer,
  SmartPocket,
  Transaction,
  TransactionCategory,
  UpcomingBill,
  RefundCase,
} from '@/types'
import { ALL_CATEGORIES } from '@/types'
import {
  daysFromToday,
  formatINR,
  getCurrentMonthKey,
  getMonthKey,
  getMonthLabel,
  getRelativeMonthKey,
} from '@/lib/utils'
import { detectDuplicateTransactions } from '@/lib/refundEngine'

/**
 * Counts a transaction toward net spending (excludes Failed and subtracts refund credits).
 */
export function calculateNetSpending(transactions: Transaction[]): number {
  let debits = 0
  let credits = 0
  for (const tx of transactions) {
    if (tx.type === 'debit' && tx.status !== 'Failed') {
      debits += tx.amount
    } else if (tx.type === 'refund_credit' && tx.status === 'Refund Received') {
      credits += tx.amount
    }
  }
  return Math.max(0, debits - credits)
}

export function getMonthTransactions(
  transactions: Transaction[],
  monthKey: string,
): Transaction[] {
  return transactions.filter((t) => getMonthKey(t.date) === monthKey)
}

export function getCategoryTotals(
  transactions: Transaction[],
): Record<TransactionCategory, number> {
  const totals = Object.fromEntries(
    ALL_CATEGORIES.map((c) => [c, 0]),
  ) as Record<TransactionCategory, number>

  for (const tx of transactions) {
    if (tx.type === 'debit' && tx.status !== 'Failed') {
      totals[tx.category] += tx.amount
    } else if (tx.type === 'refund_credit' && tx.status === 'Refund Received') {
      totals[tx.category] = Math.max(0, totals[tx.category] - tx.amount)
    }
  }
  return totals
}

export function calculateWalletSummary(
  transactions: Transaction[],
  incomes: IncomeRecord[],
  bills: UpcomingBill[],
  pockets: SmartPocket[],
  emergencyOverride?: number,
  plannedExtraCommitments = 0,
  daysWindow = 30,
) {
  const currentMonth = getCurrentMonthKey()
  const prevMonth = getRelativeMonthKey(-1)

  const currentMonthIncomes = incomes.filter((i) => getMonthKey(i.date) === currentMonth)
  const prevMonthIncomes = incomes.filter((i) => getMonthKey(i.date) === prevMonth)

  const currentMonthTx = getMonthTransactions(transactions, currentMonth)
  const prevMonthTx = getMonthTransactions(transactions, prevMonth)

  const monthlyIncome = currentMonthIncomes.reduce((acc, i) => acc + i.amount, 0)
  const prevMonthlyIncome = prevMonthIncomes.reduce((acc, i) => acc + i.amount, 0)

  const monthlySpending = calculateNetSpending(currentMonthTx)
  const prevMonthlySpending = calculateNetSpending(prevMonthTx)

  const totalAllIncome = incomes.reduce((acc, i) => acc + i.amount, 0)
  const totalAllSpending = calculateNetSpending(transactions)

  // Dynamic simulated wallet balance = current month income - spending + any prior months' net?
  // For clarity, let's tie wallet balance cleanly to totalAllIncome - totalAllSpending
  // so adding demo money or deleting ANY transaction visibly updates Wallet Balance.
  const walletBalance = Math.max(0, totalAllIncome - totalAllSpending)

  const unpaidUpcomingBills = bills.filter((b) => {
    if (b.isPaid) return false
    const diff = daysFromToday(b.dueDate)
    return diff >= -2 && diff <= daysWindow
  })

  const upcomingBillsTotal = unpaidUpcomingBills.reduce((acc, b) => acc + b.amount, 0)

  const emergencyPocket = pockets.find((p) => p.isEmergencyReserve)
  const emergencyReserve =
    emergencyOverride !== undefined
      ? emergencyOverride
      : (emergencyPocket?.allocated ?? 0)

  const totalAllocatedPockets = pockets.reduce((acc, p) => acc + p.allocated, 0)
  const nonEmergencyAllocated = pockets
    .filter((p) => !p.isEmergencyReserve)
    .reduce((acc, p) => acc + p.allocated, 0)

  // Safe-to-Spend formula: Available Balance - Upcoming Bills - Planned Commitments - Emergency Reserve
  // Note: Pocket allocations are virtual tags (not double-counted against bills or emergency reserve).
  const safeToSpend = Math.max(
    0,
    walletBalance - upcomingBillsTotal - plannedExtraCommitments - emergencyReserve,
  )

  return {
    walletBalance,
    monthlyIncome,
    prevMonthlyIncome,
    monthlySpending,
    prevMonthlySpending,
    upcomingBillsTotal,
    unpaidUpcomingBills,
    emergencyReserve,
    totalAllocatedPockets,
    nonEmergencyAllocated,
    plannedExtraCommitments,
    safeToSpend,
    daysWindow,
  }
}

export function getPocketSpent(
  pocket: SmartPocket,
  transactions: Transaction[],
): number {
  const currentMonth = getCurrentMonthKey()
  const monthTx = getMonthTransactions(transactions, currentMonth)

  // Sum transactions explicitly assigned to this pocket + directSpent recorded manually
  const linkedTxSpent = monthTx
    .filter((t) => t.type === 'debit' && t.status !== 'Failed' && t.pocketId === pocket.id)
    .reduce((acc, t) => acc + t.amount, 0)

  return pocket.directSpent + linkedTxSpent
}

export function getMonthlySeries(
  transactions: Transaction[],
  incomes: IncomeRecord[],
) {
  const keys = [getRelativeMonthKey(-2), getRelativeMonthKey(-1), getCurrentMonthKey()]
  return keys.map((key) => {
    const inc = incomes
      .filter((i) => getMonthKey(i.date) === key)
      .reduce((acc, i) => acc + i.amount, 0)
    const exp = calculateNetSpending(getMonthTransactions(transactions, key))
    return {
      monthKey: key,
      month: getMonthLabel(key),
      income: inc,
      expenses: exp,
      savings: Math.max(0, inc - exp),
    }
  })
}

export function getWeeklySpendingSeries(transactions: Transaction[]) {
  const days: { date: string; day: string; amount: number }[] = []
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(today.getDate() - i)
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`
    const dayLabel = d.toLocaleDateString('en-IN', { weekday: 'short' })
    const spent = transactions
      .filter((t) => t.date === iso && t.type === 'debit' && t.status !== 'Failed')
      .reduce((acc, t) => acc + t.amount, 0)
    days.push({ date: iso, day: dayLabel, amount: spent })
  }
  return days
}

export function generateAIInsights(
  transactions: Transaction[],
  incomes: IncomeRecord[],
  bills: UpcomingBill[],
  pockets: SmartPocket[],
  refundCases: RefundCase[],
): AIInsight[] {
  const insights: AIInsight[] = []
  const currentMonth = getCurrentMonthKey()
  const prevMonth = getRelativeMonthKey(-1)

  const curTotals = getCategoryTotals(getMonthTransactions(transactions, currentMonth))
  const prevTotals = getCategoryTotals(getMonthTransactions(transactions, prevMonth))

  // Category month-over-month comparisons
  const increases: { category: TransactionCategory; cur: number; prev: number; pct: number }[] = []
  for (const cat of ALL_CATEGORIES) {
    const cur = curTotals[cat]
    const prev = prevTotals[cat]
    if (cur > 0 && prev > 0) {
      const pct = Math.round(((cur - prev) / prev) * 100)
      if (pct >= 12) {
        increases.push({ category: cat, cur, prev, pct })
      }
    }
  }
  increases.sort((a, b) => b.pct - a.pct)

  if (increases.length > 0) {
    const top = increases[0]
    insights.push({
      id: `mom-${top.category}`,
      title: `${top.category} spend up ${top.pct}%`,
      message: `You spent ${formatINR(top.cur)} on ${top.category.toLowerCase()} this month — ${top.pct}% higher than last month (${formatINR(top.prev)}). Consider adjusting your ${top.category.toLowerCase()} budget.`,
      severity: top.pct >= 25 ? 'warning' : 'info',
      metric: `+${top.pct}%`,
      category: top.category,
      actionLabel: 'Review spending',
      actionPath: '/spending',
    })
  }

  // Highest spending category
  const ranked = (Object.entries(curTotals) as [TransactionCategory, number][])
    .filter(([, val]) => val > 0)
    .sort((a, b) => b[1] - a[1])

  if (ranked.length > 0) {
    const [topCat, topVal] = ranked[0]
    const total = ranked.reduce((s, [, v]) => s + v, 0)
    const share = total > 0 ? Math.round((topVal / total) * 100) : 0
    insights.push({
      id: 'top-category',
      title: `${topCat} is your top category`,
      message: `${topCat} accounts for ${share}% (${formatINR(topVal)}) of this month's net spending.`,
      severity: 'info',
      metric: formatINR(topVal),
      category: topCat,
      actionLabel: 'Open tracker',
      actionPath: '/spending',
    })
  }

  // Refund & duplicate alerts
  const pendingRefunds = refundCases.filter((r) => r.status !== 'Refund Received')
  if (pendingRefunds.length > 0) {
    const totalPending = pendingRefunds.reduce((s, r) => s + r.expectedRefundAmount, 0)
    insights.push({
      id: 'pending-refunds',
      title: `${pendingRefunds.length} refund case(s) to monitor`,
      message: `Refund Guardian is tracking ${formatINR(totalPending)} across ${pendingRefunds.length} active or review-needed case(s).`,
      severity: 'alert',
      metric: formatINR(totalPending),
      actionLabel: 'Track refunds',
      actionPath: '/refund-guardian',
    })
  }

  const dups = detectDuplicateTransactions(transactions)
  if (dups.length > 0) {
    insights.push({
      id: 'duplicate-alert',
      title: 'Possible duplicate charge spotted',
      message: dups[0].reason,
      severity: 'alert',
      metric: formatINR(dups[0].amount),
      actionLabel: 'Inspect charge',
      actionPath: '/refund-guardian',
    })
  }

  // Pocket utilization warning
  for (const pocket of pockets) {
    const spent = getPocketSpent(pocket, transactions)
    const limit = pocket.monthlyLimit ?? pocket.allocated
    if (limit > 0 && spent >= limit * 0.85 && !pocket.isEmergencyReserve) {
      const pct = Math.round((spent / limit) * 100)
      insights.push({
        id: `pocket-${pocket.id}`,
        title: `${pocket.name} pocket at ${pct}%`,
        message: `You have used ${formatINR(spent)} out of ${formatINR(limit)} allocated in your ${pocket.name} virtual pocket.`,
        severity: pct >= 100 ? 'alert' : 'warning',
        metric: `${pct}%`,
        actionLabel: 'Manage pockets',
        actionPath: '/pockets',
      })
      break
    }
  }

  // Positive savings insight
  const summary = calculateWalletSummary(transactions, incomes, bills, pockets)
  if (summary.monthlyIncome > summary.monthlySpending) {
    const saved = summary.monthlyIncome - summary.monthlySpending
    const rate = Math.round((saved / summary.monthlyIncome) * 100)
    insights.push({
      id: 'savings-rate',
      title: `Healthy ${rate}% monthly surplus`,
      message: `Your income exceeds spending by ${formatINR(saved)} this month. Safe-to-spend after bills and reserve is ${formatINR(summary.safeToSpend)}.`,
      severity: 'positive',
      metric: `${rate}%`,
      actionLabel: 'View Safe-to-Spend',
      actionPath: '/safe-to-spend',
    })
  }

  return insights.slice(0, 5)
}

export function getRecommendedOffers(
  offers: MerchantOffer[],
  transactions: Transaction[],
): { offer: MerchantOffer; reason: string; isTopMatch: boolean }[] {
  const curTotals = getCategoryTotals(
    getMonthTransactions(transactions, getCurrentMonthKey()),
  )
  const rankedCategories = (Object.entries(curTotals) as [TransactionCategory, number][])
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1])
    .map(([cat]) => cat)

  return offers
    .map((offer) => {
      const rankIndex = rankedCategories.indexOf(offer.category)
      const spent = curTotals[offer.category] ?? 0
      const isTopMatch = rankIndex >= 0 && rankIndex < 4
      const reason =
        spent > 0
          ? `Matched because you spent ${formatINR(spent)} on ${offer.category.toLowerCase()} this month.`
          : `General demo partner offer in ${offer.category}.`
      return { offer, reason, isTopMatch, rank: rankIndex === -1 ? 99 : rankIndex }
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ offer, reason, isTopMatch }) => ({ offer, reason, isTopMatch }))
}

export function buildDerivedNotifications(
  bills: UpcomingBill[],
  refundCases: RefundCase[],
  transactions: Transaction[],
  pockets: SmartPocket[],
): AppNotification[] {
  const list: AppNotification[] = []
  const todayIso = new Date().toISOString().slice(0, 10)

  const soonBills = bills.filter((b) => !b.isPaid && daysFromToday(b.dueDate) <= 7)
  if (soonBills.length > 0) {
    list.push({
      id: 'notif-bill-soon',
      title: `${soonBills.length} bill(s) due within 7 days`,
      message: `${soonBills.map((b) => `${b.title} (${formatINR(b.amount)})`).join(', ')}.`,
      type: 'bill',
      date: todayIso,
      read: false,
      link: '/safe-to-spend',
    })
  }

  const reviewRefunds = refundCases.filter(
    (r) => r.status === 'Needs Review' || r.status === 'Refund Initiated',
  )
  if (reviewRefunds.length > 0) {
    list.push({
      id: 'notif-refund-review',
      title: `${reviewRefunds.length} refund(s) need attention`,
      message: `${reviewRefunds[0].merchant} (${formatINR(reviewRefunds[0].expectedRefundAmount)}) is currently ${reviewRefunds[0].status}.`,
      type: 'refund',
      date: todayIso,
      read: false,
      link: '/refund-guardian',
    })
  }

  const dups = detectDuplicateTransactions(transactions)
  if (dups.length > 0) {
    list.push({
      id: 'notif-dup',
      title: 'Possible duplicate transaction',
      message: `${dups[0].merchant} has repeated ${formatINR(dups[0].amount)} charges.`,
      type: 'spending',
      date: todayIso,
      read: false,
      link: '/refund-guardian',
    })
  }

  const nearLimitPocket = pockets.find((p) => {
    const spent = getPocketSpent(p, transactions)
    const lim = p.monthlyLimit ?? p.allocated
    return !p.isEmergencyReserve && lim > 0 && spent / lim >= 0.8
  })
  if (nearLimitPocket) {
    const spent = getPocketSpent(nearLimitPocket, transactions)
    list.push({
      id: 'notif-pocket',
      title: `${nearLimitPocket.name} budget alert`,
      message: `Spent ${formatINR(spent)} of ${formatINR(nearLimitPocket.allocated)} in ${nearLimitPocket.name}.`,
      type: 'budget',
      date: todayIso,
      read: false,
      link: '/pockets',
    })
  }

  return list
}
