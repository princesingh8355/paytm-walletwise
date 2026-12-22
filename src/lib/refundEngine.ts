import type {
  DuplicateGroup,
  RefundAnalysisResult,
  RefundCase,
  RefundTimelineStep,
  Transaction,
  UserProfile,
} from '@/types'
import { daysBetween, formatDate, formatINR } from '@/lib/utils'

export const REFUND_TIMELINE_ORDER: RefundTimelineStep[] = [
  'Payment Made',
  'Refund Requested',
  'Refund Processing',
  'Refund Received',
]

function normalizeMerchant(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '')
}

function merchantsMatch(a: string, b: string): boolean {
  const na = normalizeMerchant(a)
  const nb = normalizeMerchant(b)
  if (!na || !nb) return false
  return na === nb || na.includes(nb) || nb.includes(na)
}

/**
 * Finds potential duplicate debit transactions (same merchant, same amount, within 3 days).
 */
export function detectDuplicateTransactions(transactions: Transaction[]): DuplicateGroup[] {
  const debits = transactions.filter(
    (t) => t.type === 'debit' && t.status !== 'Failed' && t.status !== 'Refund Received',
  )
  const groupsMap = new Map<string, Transaction[]>()

  for (const tx of debits) {
    const key = `${normalizeMerchant(tx.merchant)}_${tx.amount}`
    const existing = groupsMap.get(key) ?? []
    existing.push(tx)
    groupsMap.set(key, existing)
  }

  const duplicates: DuplicateGroup[] = []

  for (const [key, list] of groupsMap.entries()) {
    if (list.length < 2) continue
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date))
    const closePairs: Transaction[] = []

    for (let i = 0; i < sorted.length; i++) {
      for (let j = i + 1; j < sorted.length; j++) {
        if (daysBetween(sorted[i].date, sorted[j].date) <= 3) {
          if (!closePairs.some((t) => t.id === sorted[i].id)) closePairs.push(sorted[i])
          if (!closePairs.some((t) => t.id === sorted[j].id)) closePairs.push(sorted[j])
        }
      }
    }

    if (closePairs.length >= 2) {
      const gap = daysBetween(closePairs[0].date, closePairs[closePairs.length - 1].date)
      duplicates.push({
        key,
        merchant: closePairs[0].merchant,
        amount: closePairs[0].amount,
        transactions: closePairs,
        reason:
          gap === 0
            ? `Two identical ${formatINR(closePairs[0].amount)} charges on the same day (${formatDate(closePairs[0].date)}). Please verify if both were intentional.`
            : `Identical ${formatINR(closePairs[0].amount)} charges within ${gap} day(s) for ${closePairs[0].merchant}.`,
      })
    }
  }

  return duplicates
}

/**
 * Analyzes a RefundCase against the user's transaction records without inventing facts.
 */
export function analyzeRefundCase(
  refundCase: RefundCase,
  transactions: Transaction[],
): RefundAnalysisResult {
  const duplicateGroups = detectDuplicateTransactions(transactions)
  const matchingDupGroup = duplicateGroups.find(
    (g) =>
      merchantsMatch(g.merchant, refundCase.merchant) &&
      g.amount === refundCase.originalAmount,
  )

  const original = transactions.find(
    (t) =>
      t.type === 'debit' &&
      (t.id.toLowerCase() === refundCase.transactionId.trim().toLowerCase() ||
        (merchantsMatch(t.merchant, refundCase.merchant) &&
          Math.abs(t.amount - refundCase.originalAmount) < 1 &&
          daysBetween(t.date, refundCase.paymentDate) <= 3)),
  )

  const refundCredit = transactions.find(
    (t) =>
      t.type === 'refund_credit' &&
      ((t.linkedTransactionId &&
        t.linkedTransactionId.toLowerCase() === refundCase.transactionId.trim().toLowerCase()) ||
        (merchantsMatch(t.merchant, refundCase.merchant) &&
          t.date >= refundCase.paymentDate)),
  )

  // Case 1: Refund credit found in records
  if (refundCredit || refundCase.status === 'Refund Received') {
    const credited = refundCredit?.amount ?? refundCase.receivedRefundAmount ?? 0
    if (credited > 0 && Math.abs(credited - refundCase.expectedRefundAmount) >= 1) {
      return {
        caseId: refundCase.id,
        matchedOriginal: original,
        matchedRefundCredit: refundCredit,
        matchStatus: 'amount_mismatch',
        confidence: 'High',
        headline: 'Refund amount mismatch detected',
        explanation: `Expected ${formatINR(refundCase.expectedRefundAmount)}, but records show a credit of ${formatINR(credited)} (difference: ${formatINR(Math.abs(refundCase.expectedRefundAmount - credited))}).`,
        recommendedAction:
          'Check if the merchant deducted a cancellation, delivery, or convenience fee. If unexpected, share a complaint draft with support.',
        duplicateTransactions: matchingDupGroup?.transactions ?? [],
      }
    }

    return {
      caseId: refundCase.id,
      matchedOriginal: original,
      matchedRefundCredit: refundCredit,
      matchStatus: 'matched_completed',
      confidence: refundCredit ? 'High' : 'Medium',
      headline: 'Matching refund credit verified',
      explanation: refundCredit
        ? `Matched original payment (${original?.id ?? refundCase.transactionId}) with refund credit ${refundCredit.id} of ${formatINR(refundCredit.amount)} on ${formatDate(refundCredit.date)}.`
        : `This case is marked Refund Received (${formatINR(credited || refundCase.expectedRefundAmount)}), though no separate credit entry is recorded yet.`,
      recommendedAction: 'No further action needed. Keep this record for your reference.',
      duplicateTransactions: matchingDupGroup?.transactions ?? [],
    }
  }

  // Case 2: Original payment not found at all
  if (!original) {
    return {
      caseId: refundCase.id,
      matchedOriginal: undefined,
      matchedRefundCredit: undefined,
      matchStatus: 'not_found',
      confidence: 'Low',
      headline: 'Refund not found in records',
      explanation:
        'Refund not found in the records you provided. Please verify with your payment provider.',
      recommendedAction:
        'Double-check the transaction ID, payment date, or upload/add the original payment record before escalating.',
      duplicateTransactions: [],
    }
  }

  // Case 3: Duplicate payment detected
  if (matchingDupGroup) {
    return {
      caseId: refundCase.id,
      matchedOriginal: original,
      matchedRefundCredit: undefined,
      matchStatus: 'duplicate_detected',
      confidence: 'High',
      headline: 'Possible duplicate payment flagged',
      explanation: `${matchingDupGroup.reason} No matching refund credit was found in the records you provided.`,
      recommendedAction:
        'Confirm both orders/charges in the merchant app. If charged twice for one order, raise a complaint draft with both transaction IDs.',
      duplicateTransactions: matchingDupGroup.transactions,
    }
  }

  // Case 4: Expected refund differs from original debit (partial/mismatch check)
  if (refundCase.expectedRefundAmount > refundCase.originalAmount) {
    return {
      caseId: refundCase.id,
      matchedOriginal: original,
      matchedRefundCredit: undefined,
      matchStatus: 'amount_mismatch',
      confidence: 'High',
      headline: 'Expected refund exceeds original charge',
      explanation: `The expected refund (${formatINR(refundCase.expectedRefundAmount)}) is higher than the matched payment ${original.id} (${formatINR(original.amount)}).`,
      recommendedAction:
        'Verify the refund claim amount or confirm if a separate payment was made.',
      duplicateTransactions: [],
    }
  }

  // Case 5: Original matched, refund still pending/processing — check if overdue
  const todayIso = new Date().toISOString().slice(0, 10)
  const isOverdue = refundCase.expectedRefundDate < todayIso
  return {
    caseId: refundCase.id,
    matchedOriginal: original,
    matchedRefundCredit: undefined,
    matchStatus: isOverdue ? 'not_found' : 'matched_processing',
    confidence: 'Medium',
    headline: isOverdue
      ? 'Expected refund date passed — not yet in records'
      : 'Original payment matched — refund pending',
    explanation: isOverdue
      ? `Original transaction ${original.id} (${formatINR(original.amount)} on ${formatDate(original.date)}) is matched, but the expected refund by ${formatDate(refundCase.expectedRefundDate)} is not found in the records you provided. Please verify with your payment provider.`
      : `Original transaction ${original.id} (${formatINR(original.amount)}) is matched. Refund credit of ${formatINR(refundCase.expectedRefundAmount)} is expected by ${formatDate(refundCase.expectedRefundDate)}.`,
    recommendedAction: isOverdue
      ? 'Generate a polite follow-up complaint draft with your transaction details and share it with the merchant or bank.'
      : 'Most bank/UPI refunds settle in 3–7 business days. Continue monitoring this timeline.',
    duplicateTransactions: [],
  }
}

export function generateComplaintDraft(params: {
  merchant: string
  transactionId: string
  amount: number
  paymentDate: string
  refundDate?: string
  status: string
  problemDescription: string
  user?: UserProfile
}): { subject: string; body: string } {
  const {
    merchant,
    transactionId,
    amount,
    paymentDate,
    refundDate,
    status,
    problemDescription,
    user,
  } = params

  const subject = `Refund Status Inquiry — Txn ${transactionId} (${formatINR(amount)}) | ${merchant}`
  const expectedLine = refundDate
    ? `• Expected Refund Date: ${formatDate(refundDate)}\n`
    : ''
  const userName = user?.name ?? 'Account Holder'
  const userEmail = user?.email ?? 'demo.user@walletwise.example'
  const userPhone = user?.phone ?? '+91-XXXXXXXXXX'

  const body = `Subject: ${subject}

Dear ${merchant} Support / Payment Grievance Team,

I am writing to politely request an update regarding a payment and refund verification for the transaction listed below.

Transaction Details:
• Merchant: ${merchant}
• Transaction ID / Reference: ${transactionId}
• Amount: ${formatINR(amount)}
• Payment Date: ${formatDate(paymentDate)}
${expectedLine}• Current Status in My Records: ${status}

Summary of Issue:
${problemDescription.trim() || 'A matching refund credit is not yet reflected in my payment records for the above transaction.'}

Requested Resolution:
1. Please verify the current settlement status of this transaction/refund in your records.
2. If the refund has already been processed, kindly share the ARN / UTR / RRN reference number so I can trace it with my payment provider.
3. If the refund has not yet been initiated or completed, please confirm the expected credit timeline.

Thank you for your time and assistance. I look forward to your reply.

Sincerely,
${userName}
Email: ${userEmail}
Phone: ${userPhone}

---
Draft generated locally by Paytm WalletWise (Hackathon Prototype). Review all details before sending to any real provider.`

  return { subject, body }
}
