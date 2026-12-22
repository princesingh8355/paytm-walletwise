import type { ChatMessage, TransactionCategory, WalletState } from '@/types'
import { ALL_CATEGORIES } from '@/types'
import { formatDate, formatINR, getCurrentMonthKey, getRelativeMonthKey } from '@/lib/utils'
import {
  calculateWalletSummary,
  getCategoryTotals,
  getMonthTransactions,
  getPocketSpent,
} from '@/lib/insightsEngine'
import { detectDuplicateTransactions } from '@/lib/refundEngine'

export const SUGGESTED_QUESTIONS = [
  'Where did my money go this month?',
  'How much did I spend on food?',
  'Which refund is pending?',
  'How much can I safely spend?',
  'Which category has the highest spending?',
  'How much money should I allocate for next week?',
  'Are there any duplicate transactions?',
]

function findMentionedCategory(q: string): TransactionCategory | undefined {
  const lower = q.toLowerCase()
  for (const cat of ALL_CATEGORIES) {
    if (lower.includes(cat.toLowerCase())) return cat
  }
  if (lower.includes('dining') || lower.includes('swiggy') || lower.includes('zomato')) return 'Food'
  if (lower.includes('grocery') || lower.includes('veggie')) return 'Groceries'
  if (lower.includes('cab') || lower.includes('uber') || lower.includes('commute')) return 'Travel'
  if (lower.includes('petrol') || lower.includes('diesel') || lower.includes('gas')) return 'Fuel'
  if (lower.includes('medicine') || lower.includes('pharmacy') || lower.includes('doctor')) return 'Healthcare'
  if (lower.includes('movie') || lower.includes('netflix')) return 'Entertainment'
  if (lower.includes('college') || lower.includes('course') || lower.includes('tuition')) return 'Education'
  if (lower.includes('electricity') || lower.includes('broadband') || lower.includes('wifi')) return 'Bills'
  return undefined
}

/**
 * Deterministic, data-grounded financial assistant using ONLY the user's actual app records.
 */
export function answerFinancialQuestion(
  question: string,
  state: WalletState,
): Omit<ChatMessage, 'id' | 'timestamp'> {
  const q = question.toLowerCase().trim()
  const curMonthKey = getCurrentMonthKey()
  const prevMonthKey = getRelativeMonthKey(-1)
  const curTx = getMonthTransactions(state.transactions, curMonthKey)
  const prevTx = getMonthTransactions(state.transactions, prevMonthKey)
  const curTotals = getCategoryTotals(curTx)
  const prevTotals = getCategoryTotals(prevTx)

  const summary = calculateWalletSummary(
    state.transactions,
    state.incomes,
    state.bills,
    state.pockets,
    state.settings.emergencyReserveOverride,
    state.settings.plannedExtraCommitments,
    30,
  )

  const ranked = (Object.entries(curTotals) as [TransactionCategory, number][])
    .filter(([, amt]) => amt > 0)
    .sort((a, b) => b[1] - a[1])

  // 1. Safe-to-spend
  if (q.includes('safe') || q.includes('spend safely') || q.includes('left to spend')) {
    const summary7 = calculateWalletSummary(
      state.transactions,
      state.incomes,
      state.bills,
      state.pockets,
      state.settings.emergencyReserveOverride,
      state.settings.plannedExtraCommitments,
      7,
    )
    return {
      role: 'assistant',
      sourceLabel: 'Local Rule Engine • Live Wallet Data',
      content: `Based on your current simulated records, your available wallet balance is ${formatINR(summary.walletBalance)}. After setting aside ${formatINR(summary.upcomingBillsTotal)} in upcoming bills (next 30 days), ${formatINR(summary.emergencyReserve)} for your emergency reserve${summary.plannedExtraCommitments > 0 ? `, and ${formatINR(summary.plannedExtraCommitments)} in extra commitments` : ''}, your estimated safe-to-spend amount is ${formatINR(summary.safeToSpend)}.\n\nFor the next 7 days specifically (bills due: ${formatINR(summary7.upcomingBillsTotal)}), your safe-to-spend estimate is ${formatINR(summary7.safeToSpend)}. This is a budgeting estimate, not guaranteed financial advice.`,
      highlights: [
        { label: 'Wallet Balance', value: formatINR(summary.walletBalance) },
        { label: 'Upcoming Bills (30d)', value: formatINR(summary.upcomingBillsTotal) },
        { label: 'Emergency Reserve', value: formatINR(summary.emergencyReserve) },
        { label: 'Safe-to-Spend (30d)', value: formatINR(summary.safeToSpend) },
      ],
    }
  }

  // 2. Duplicate transactions
  if (q.includes('duplicate') || q.includes('twice') || q.includes('double charge')) {
    const dups = detectDuplicateTransactions(state.transactions)
    if (dups.length === 0) {
      return {
        role: 'assistant',
        sourceLabel: 'Refund Guardian • Live Records',
        content:
          'I checked your recorded debit transactions and did not find any potential duplicate charges (same merchant and amount within 3 days).',
      }
    }
    const listText = dups
      .map(
        (d, idx) =>
          `${idx + 1}. ${d.merchant} — ${formatINR(d.amount)} (${d.transactions.length} entries: ${d.transactions.map((t) => `${t.id} on ${formatDate(t.date)}`).join(', ')})`,
      )
      .join('\n')
    return {
      role: 'assistant',
      sourceLabel: 'Refund Guardian • Duplicate Check',
      content: `I flagged ${dups.length} possible duplicate payment group(s) in your records:\n\n${listText}\n\nPlease verify with the merchant or payment provider before raising a dispute.`,
      highlights: dups.slice(0, 2).map((d) => ({
        label: d.merchant,
        value: `${d.transactions.length}× ${formatINR(d.amount)}`,
      })),
    }
  }

  // 3. Refunds
  if (q.includes('refund') || q.includes('missing') || q.includes('pending')) {
    const active = state.refundCases.filter((r) => r.status !== 'Refund Received')
    const completed = state.refundCases.filter((r) => r.status === 'Refund Received')
    if (active.length === 0 && completed.length === 0) {
      return {
        role: 'assistant',
        sourceLabel: 'Refund Guardian • Live Records',
        content: 'You currently have no refund cases recorded in Refund Guardian.',
      }
    }
    const activeLines = active
      .map(
        (r) =>
          `• ${r.merchant} (${r.transactionId}): ${formatINR(r.expectedRefundAmount)} — ${r.status} (expected ${formatDate(r.expectedRefundDate)})`,
      )
      .join('\n')
    const activeTotal = active.reduce((s, r) => s + r.expectedRefundAmount, 0)
    return {
      role: 'assistant',
      sourceLabel: 'Refund Guardian • Live Records',
      content:
        active.length > 0
          ? `You have ${active.length} open/review refund case(s) totaling ${formatINR(activeTotal)}:\n\n${activeLines}\n\n${completed.length} refund case(s) are marked Refund Received. You can inspect matching evidence and generate complaint drafts inside Refund Guardian.`
          : `All ${completed.length} tracked refund case(s) are marked Refund Received. No pending refunds appear in your current records.`,
      highlights: [
        { label: 'Active Cases', value: String(active.length) },
        { label: 'Pending Amount', value: formatINR(activeTotal) },
        { label: 'Completed Cases', value: String(completed.length) },
      ],
    }
  }

  // 4. Weekly allocation suggestion
  if (q.includes('allocate') || q.includes('next week') || q.includes('weekly budget')) {
    const summary7 = calculateWalletSummary(
      state.transactions,
      state.incomes,
      state.bills,
      state.pockets,
      state.settings.emergencyReserveOverride,
      state.settings.plannedExtraCommitments,
      7,
    )
    const weeklyPool = Math.round(summary7.safeToSpend / 4)
    const essentialsShare = Math.round(weeklyPool * 0.45)
    const transportShare = Math.round(weeklyPool * 0.25)
    const flexShare = Math.max(0, weeklyPool - essentialsShare - transportShare)
    return {
      role: 'assistant',
      sourceLabel: 'Budget Planner • Live Wallet Data',
      content: `Using your 7-day safe-to-spend balance of ${formatINR(summary7.safeToSpend)}, spreading it evenly over ~4 weeks gives a suggested weekly allowance of about ${formatINR(weeklyPool)}:\n\n• Food & Groceries (~45%): ${formatINR(essentialsShare)}\n• Travel & Fuel (~25%): ${formatINR(transportShare)}\n• Flexible / Entertainment (~30%): ${formatINR(flexShare)}\n\nUpcoming bills due in the next 7 days (${formatINR(summary7.upcomingBillsTotal)}) are already excluded from this suggestion.`,
      highlights: [
        { label: 'Weekly Pool', value: formatINR(weeklyPool) },
        { label: 'Food & Groceries', value: formatINR(essentialsShare) },
        { label: 'Travel & Fuel', value: formatINR(transportShare) },
        { label: 'Flexible Spend', value: formatINR(flexShare) },
      ],
    }
  }

  // 5. Highest category
  if (q.includes('highest') || q.includes('most') || q.includes('top category')) {
    if (ranked.length === 0) {
      return {
        role: 'assistant',
        sourceLabel: 'Spending Tracker • Live Records',
        content: 'No spending transactions are recorded for the current month yet.',
      }
    }
    const [topCat, topAmt] = ranked[0]
    const share =
      summary.monthlySpending > 0
        ? Math.round((topAmt / summary.monthlySpending) * 100)
        : 0
    const prev = prevTotals[topCat]
    const diffMsg =
      prev > 0
        ? ` Compared to last month (${formatINR(prev)}), that is ${topAmt >= prev ? 'up' : 'down'} ${Math.abs(Math.round(((topAmt - prev) / prev) * 100))}%.`
        : ''
    return {
      role: 'assistant',
      sourceLabel: 'Spending Tracker • Live Records',
      content: `Your highest spending category this month is **${topCat}** at ${formatINR(topAmt)} (${share}% of your ${formatINR(summary.monthlySpending)} net monthly spending).${diffMsg}\n\nYour next top categories are ${ranked
        .slice(1, 3)
        .map(([c, a]) => `${c} (${formatINR(a)})`)
        .join(' and ')}.`,
      highlights: ranked.slice(0, 3).map(([c, a]) => ({ label: c, value: formatINR(a) })),
    }
  }

  // 6. Specific category query (e.g., "How much did I spend on food?")
  const mentionedCat = findMentionedCategory(q)
  if (mentionedCat) {
    const spent = curTotals[mentionedCat]
    const prev = prevTotals[mentionedCat]
    const catTx = curTx.filter(
      (t) => t.category === mentionedCat && t.type === 'debit' && t.status !== 'Failed',
    )
    const txLines = catTx
      .slice(0, 5)
      .map((t) => `• ${t.merchant}: ${formatINR(t.amount)} (${formatDate(t.date)} — ${t.status})`)
      .join('\n')
    const changeNote =
      prev > 0
        ? `Last month you spent ${formatINR(prev)} (${spent >= prev ? '+' : ''}${Math.round(((spent - prev) / prev) * 100)}%).`
        : 'There is no spending recorded in this category for last month.'
    return {
      role: 'assistant',
      sourceLabel: `Spending Tracker • ${mentionedCat}`,
      content:
        catTx.length > 0
          ? `You spent ${formatINR(spent)} net on **${mentionedCat}** this month across ${catTx.length} transaction(s). ${changeNote}\n\nTransactions:\n${txLines}`
          : `You have ₹0 recorded in **${mentionedCat}** for the current month.`,
      highlights: [
        { label: `${mentionedCat} (This Month)`, value: formatINR(spent) },
        { label: `${mentionedCat} (Last Month)`, value: formatINR(prev) },
        { label: 'Transactions', value: String(catTx.length) },
      ],
    }
  }

  // 7. Bills query
  if (q.includes('bill') || q.includes('due') || q.includes('upcoming')) {
    const unpaid = state.bills.filter((b) => !b.isPaid)
    const lines = unpaid
      .map((b) => `• ${b.title} (${b.provider}): ${formatINR(b.amount)} — due ${formatDate(b.dueDate)}`)
      .join('\n')
    return {
      role: 'assistant',
      sourceLabel: 'Upcoming Bills • Live Records',
      content:
        unpaid.length > 0
          ? `You have ${unpaid.length} unpaid upcoming bill(s) totaling ${formatINR(unpaid.reduce((s, b) => s + b.amount, 0))}:\n\n${lines}`
          : 'All upcoming bills in your records are currently marked paid.',
      highlights: [
        { label: 'Unpaid Bills', value: String(unpaid.length) },
        {
          label: 'Total Due',
          value: formatINR(unpaid.reduce((s, b) => s + b.amount, 0)),
        },
      ],
    }
  }

  // 8. Pockets query
  if (q.includes('pocket') || q.includes('budget')) {
    const lines = state.pockets
      .map((p) => {
        const spent = getPocketSpent(p, state.transactions)
        return `• ${p.name}: ${formatINR(spent)} spent / ${formatINR(p.allocated)} allocated`
      })
      .join('\n')
    return {
      role: 'assistant',
      sourceLabel: 'Smart Pockets • Virtual Allocations',
      content: `Here is your current virtual pocket breakdown (remember, these are budgeting tags, not separate bank accounts):\n\n${lines}`,
      highlights: state.pockets.slice(0, 3).map((p) => ({
        label: p.name,
        value: formatINR(Math.max(0, p.allocated - getPocketSpent(p, state.transactions))) + ' left',
      })),
    }
  }

  // 9. Overall spending breakdown ("Where did my money go this month?")
  if (
    q.includes('where') ||
    q.includes('summary') ||
    q.includes('month') ||
    q.includes('balance') ||
    q.includes('income') ||
    q.includes('spend')
  ) {
    const topLines = ranked
      .slice(0, 5)
      .map(([cat, amt]) => `• ${cat}: ${formatINR(amt)}`)
      .join('\n')
    return {
      role: 'assistant',
      sourceLabel: 'WalletWise Summary • Live Records',
      content: `Here is your financial snapshot for the current month:\n\n• Income: ${formatINR(summary.monthlyIncome)}\n• Net Spending: ${formatINR(summary.monthlySpending)}\n• Wallet Balance: ${formatINR(summary.walletBalance)}\n• Safe-to-Spend (30d): ${formatINR(summary.safeToSpend)}\n\nTop Spending Categories:\n${topLines || '• No transactions yet.'}`,
      highlights: [
        { label: 'Income', value: formatINR(summary.monthlyIncome) },
        { label: 'Net Spending', value: formatINR(summary.monthlySpending) },
        { label: 'Wallet Balance', value: formatINR(summary.walletBalance) },
        { label: 'Safe-to-Spend', value: formatINR(summary.safeToSpend) },
      ],
    }
  }

  // Fallback grounded response
  return {
    role: 'assistant',
    sourceLabel: 'Local Rule Engine • Grounded Assistant',
    content: `I can only answer using your recorded Paytm WalletWise demo data (${state.transactions.length} transactions, ${state.refundCases.length} refund cases, ${state.pockets.length} pockets, and ${state.bills.length} bills).\n\nTry asking:\n• "Where did my money go this month?"\n• "How much did I spend on food?"\n• "Which refund is pending?"\n• "How much can I safely spend?"\n• "Are there any duplicate transactions?"`,
  }
}
