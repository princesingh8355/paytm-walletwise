import * as React from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  FileText,
  Plus,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { StatusBadge } from '@/components/StatusBadge'
import { TransactionModal } from '@/components/TransactionModal'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import {
  REFUND_TIMELINE_ORDER,
  analyzeRefundCase,
  detectDuplicateTransactions,
  generateComplaintDraft,
} from '@/lib/refundEngine'
import { downloadTextFile, formatDate, formatINR, toISODate } from '@/lib/utils'
import {
  ALL_PAYMENT_METHODS,
  ALL_STATUSES,
  type PaymentMethod,
  type RefundCase,
  type RefundTimelineStep,
  type TransactionStatus,
} from '@/types'

type GuardianTab = 'all' | 'pending' | 'review' | 'completed' | 'failed' | 'duplicates'

export function RefundGuardianPage() {
  const { state, addRefundCase, updateRefundStatus, deleteRefundCase } = useWallet()
  const { toast } = useToast()

  const [tab, setTab] = React.useState<GuardianTab>('all')
  const [txModalOpen, setTxModalOpen] = React.useState(false)
  const [refundModalOpen, setRefundModalOpen] = React.useState(false)

  // Add refund request form state
  const [transactionId, setTransactionId] = React.useState('')
  const [merchant, setMerchant] = React.useState('')
  const [originalAmount, setOriginalAmount] = React.useState('')
  const [expectedRefundAmount, setExpectedRefundAmount] = React.useState('')
  const [paymentDate, setPaymentDate] = React.useState(toISODate(new Date()))
  const [expectedRefundDate, setExpectedRefundDate] = React.useState(toISODate(new Date()))
  const [status, setStatus] = React.useState<TransactionStatus>('Refund Initiated')
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('UPI (Simulated)')
  const [notes, setNotes] = React.useState('')
  const [formError, setFormError] = React.useState('')

  // Complaint generator state
  const [complaintOpen, setComplaintOpen] = React.useState(false)
  const [complaintDraft, setComplaintDraft] = React.useState('')
  const [complaintMeta, setComplaintMeta] = React.useState<{
    merchant: string
    txId: string
  } | null>(null)
  const [editingDraft, setEditingDraft] = React.useState(false)
  const [copied, setCopied] = React.useState(false)

  const analyses = React.useMemo(() => {
    const map = new Map<string, ReturnType<typeof analyzeRefundCase>>()
    for (const rc of state.refundCases) {
      map.set(rc.id, analyzeRefundCase(rc, state.transactions))
    }
    return map
  }, [state.refundCases, state.transactions])

  const duplicateGroups = React.useMemo(
    () => detectDuplicateTransactions(state.transactions),
    [state.transactions],
  )

  const failedTransactions = React.useMemo(
    () => state.transactions.filter((t) => t.status === 'Failed'),
    [state.transactions],
  )

  const pendingCases = state.refundCases.filter(
    (r) => r.status === 'Pending' || r.status === 'Refund Initiated',
  )
  const reviewCases = state.refundCases.filter((r) => r.status === 'Needs Review')
  const completedCases = state.refundCases.filter((r) => r.status === 'Refund Received')

  const displayedCases = React.useMemo(() => {
    if (tab === 'pending') return pendingCases
    if (tab === 'review') return reviewCases
    if (tab === 'completed') return completedCases
    return state.refundCases
  }, [tab, state.refundCases, pendingCases, reviewCases, completedCases])

  const handleAddRefund = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    const orig = Number(originalAmount)
    const exp = Number(expectedRefundAmount || originalAmount)
    if (!merchant.trim()) {
      setFormError('Please enter a merchant name.')
      return
    }
    if (!transactionId.trim()) {
      setFormError('Please enter the transaction ID to cross-check.')
      return
    }
    if (!Number.isFinite(orig) || orig <= 0) {
      setFormError('Please enter a valid transaction amount.')
      return
    }

    const timelineStep: RefundTimelineStep =
      status === 'Refund Received'
        ? 'Refund Received'
        : status === 'Refund Initiated'
          ? 'Refund Processing'
          : 'Refund Requested'

    const created = addRefundCase({
      transactionId: transactionId.trim(),
      merchant: merchant.trim(),
      originalAmount: Math.round(orig),
      expectedRefundAmount: Math.round(exp),
      receivedRefundAmount: status === 'Refund Received' ? Math.round(exp) : undefined,
      paymentDate,
      refundRequestDate: toISODate(new Date()),
      expectedRefundDate,
      paymentMethod,
      status,
      timelineStep,
      reason: notes.trim() || 'User-submitted refund verification request.',
      notes: notes.trim() || undefined,
    })

    const analysis = analyzeRefundCase(created, state.transactions)
    toast({
      title: 'Refund request analyzed',
      description: analysis.headline,
      type:
        analysis.matchStatus === 'matched_completed'
          ? 'success'
          : analysis.matchStatus === 'not_found'
            ? 'warning'
            : 'info',
    })

    setRefundModalOpen(false)
    setTransactionId('')
    setMerchant('')
    setOriginalAmount('')
    setExpectedRefundAmount('')
    setNotes('')
  }

  const handleTimelineClick = (rc: RefundCase, step: RefundTimelineStep) => {
    const nextStatus: TransactionStatus =
      step === 'Refund Received'
        ? 'Refund Received'
        : step === 'Refund Processing'
          ? 'Refund Initiated'
          : step === 'Refund Requested'
            ? 'Pending'
            : rc.status
    updateRefundStatus(
      rc.id,
      nextStatus,
      step,
      step === 'Refund Received' ? rc.expectedRefundAmount : rc.receivedRefundAmount,
    )
    toast({
      title: `Updated ${rc.merchant} refund`,
      description: `Timeline moved to "${step}".`,
      type: step === 'Refund Received' ? 'success' : 'info',
    })
  }

  const openComplaintForCase = (rc: RefundCase) => {
    const analysis = analyses.get(rc.id)

    // Route possible duplicate payments to the specialised complaint generator.
    if (analysis?.matchStatus === 'duplicate_detected' &&
        analysis.duplicateTransactions.length > 0) {
      const duplicateIds = Array.from(
        new Set([
          rc.transactionId,
          ...analysis.duplicateTransactions.map((transaction) => transaction.id),
        ]),
      )

      openComplaintForDuplicate(
        rc.merchant,
        rc.expectedRefundAmount,
        duplicateIds,
        rc.paymentDate,
      )
      return
    }

    const draft = generateComplaintDraft({
      merchant: rc.merchant,
      transactionId: rc.transactionId,
      amount: rc.expectedRefundAmount,
      paymentDate: rc.paymentDate,
      refundDate: rc.expectedRefundDate,
      status: rc.status,
      problemDescription: `${rc.reason}\n\nAI Record Check: ${analysis?.explanation ?? 'Awaiting verification.'}`,
      user: state.user,
    })
    setComplaintDraft(draft.body)
    setComplaintMeta({ merchant: rc.merchant, txId: rc.transactionId })
    setEditingDraft(false)
    setCopied(false)
    setComplaintOpen(true)
  }

  const openComplaintForDuplicate = (merchantName: string, amount: number, ids: string[], date: string) => {
    const draft = generateComplaintDraft({
      merchant: merchantName,
      transactionId: ids.join(' / '),
      amount,
      paymentDate: date,
      status: 'Needs Review — Possible Duplicate Charge',
      problemDescription: `Two identical debit entries of ${formatINR(amount)} were detected in my records within a short window (${ids.join(', ')}). Kindly confirm whether both were settled and refund any accidental duplicate charge.`,
      user: state.user,
    })
    setComplaintDraft(draft.body)
    setComplaintMeta({ merchant: merchantName, txId: ids[0] ?? 'DUP' })
    setEditingDraft(false)
    setCopied(false)
    setComplaintOpen(true)
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(complaintDraft)
      setCopied(true)
      toast({ title: 'Complaint copied to clipboard', type: 'success' })
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      toast({ title: 'Please select and copy the text manually', type: 'warning' })
    }
  }

  const handleDownload = () => {
    const fname = `complaint-${complaintMeta?.merchant.toLowerCase().replace(/\s+/g, '-') ?? 'refund'}-${complaintMeta?.txId ?? 'draft'}.txt`
    downloadTextFile(fname, complaintDraft)
    toast({ title: 'Downloaded complaint draft (.txt)', description: fname, type: 'success' })
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-[#002970] p-6 text-white shadow-lg sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <Badge className="mb-3 border border-sky-400/30 bg-white/10 text-sky-100">
              <Sparkles className="h-3 w-3 text-[#5FD3FF]" />
              Hero Feature • AI Refund &amp; Payment Guardian
            </Badge>
            <h1 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl lg:text-4xl">
              Never lose track of your money.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-sky-100/85">
              Cross-check refund requests against your payment ledger, spot duplicate charges,
              track every step from payment to settlement, and draft polite grievance complaints
              locally — without external AI keys.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Button
              id="btn-add-refund"
              className="bg-[#0070E0] text-white hover:bg-[#0082FF]"
              onClick={() => setRefundModalOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add Refund Request
            </Button>
            <Button
              className="border border-white/20 bg-white/10 text-white hover:bg-white/20"
              onClick={() => setTxModalOpen(true)}
            >
              Track a Payment
            </Button>
          </div>
        </div>
      </section>

      {/* Summary Metrics */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Tracked Cases</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
            {state.refundCases.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Pending / Processing</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0070E0] tabular-nums">
            {pendingCases.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Needs Review</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#DC2626] tabular-nums">
            {reviewCases.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Completed Refunds</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#0F9D58] tabular-nums">
            {completedCases.length}
          </p>
        </Card>
        <Card className="col-span-2 p-4 lg:col-span-1">
          <p className="text-xs font-semibold text-slate-500">Possible Duplicates</p>
          <p className="mt-1.5 font-display text-2xl font-extrabold text-[#D97706] tabular-nums">
            {duplicateGroups.length}
          </p>
        </Card>
      </section>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['all', `All Cases (${state.refundCases.length})`],
            ['pending', `Pending (${pendingCases.length})`],
            ['review', `Needs Review (${reviewCases.length})`],
            ['completed', `Completed (${completedCases.length})`],
            ['failed', `Failed Payments (${failedTransactions.length})`],
            ['duplicates', `Duplicates (${duplicateGroups.length})`],
          ] as [GuardianTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`shrink-0 rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              tab === key
                ? 'bg-[#002970] text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content: Duplicates */}
      {tab === 'duplicates' && (
        <div className="space-y-4">
          {duplicateGroups.length === 0 ? (
            <Card className="p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F9D58]" />
              <p className="mt-3 text-sm font-bold text-[#0B1F3A]">
                No duplicate-looking transactions detected
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Refund Guardian monitors for matching merchant names and amounts within 3 days.
              </p>
            </Card>
          ) : (
            duplicateGroups.map((group) => (
              <Card key={group.key} className="border-amber-200 bg-amber-50/30">
                <CardHeader className="flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div>
                    <CardTitle className="flex items-center gap-2 text-[#B45309]">
                      <AlertTriangle className="h-4 w-4" />
                      Possible Duplicate: {group.merchant} — {formatINR(group.amount)}
                    </CardTitle>
                    <CardDescription className="text-slate-600">{group.reason}</CardDescription>
                  </div>
                  <Button
                    size="sm"
                    onClick={() =>
                      openComplaintForDuplicate(
                        group.merchant,
                        group.amount,
                        group.transactions.map((t) => t.id),
                        group.transactions[0].date,
                      )
                    }
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Draft Complaint
                  </Button>
                </CardHeader>
                <CardContent className="grid gap-3 sm:grid-cols-2">
                  {group.transactions.map((tx) => (
                    <div
                      key={tx.id}
                      className="rounded-xl border border-amber-200/80 bg-white p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-xs font-bold text-[#002970]">
                          {tx.id}
                        </span>
                        <StatusBadge status={tx.status} />
                      </div>
                      <p className="mt-1 text-xs font-semibold text-[#0B1F3A]">
                        {tx.description}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-500">
                        {formatDate(tx.date)} • {tx.paymentMethod} • {formatINR(tx.amount)}
                      </p>
                    </div>
                  ))}
                </CardContent>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tab Content: Failed Payments */}
      {tab === 'failed' && (
        <div className="space-y-3">
          {failedTransactions.length === 0 ? (
            <Card className="p-10 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F9D58]" />
              <p className="mt-3 text-sm font-bold text-[#0B1F3A]">No failed payments recorded</p>
            </Card>
          ) : (
            failedTransactions.map((tx) => (
              <Card key={tx.id} className="p-5">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 text-[#DC2626]">
                      <XCircle className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-[#0B1F3A]">{tx.merchant}</p>
                        <StatusBadge status={tx.status} />
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {tx.id} • {formatDate(tx.date)} • {tx.paymentMethod}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">{tx.notes || tx.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-display text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                      {formatINR(tx.amount)}
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const draft = generateComplaintDraft({
                          merchant: tx.merchant,
                          transactionId: tx.id,
                          amount: tx.amount,
                          paymentDate: tx.date,
                          status: 'Failed (Verifying Reversal)',
                          problemDescription:
                            'This transaction shows as Failed. I am checking to confirm no amount was permanently debited or that any auto-reversal is in progress.',
                          user: state.user,
                        })
                        setComplaintDraft(draft.body)
                        setComplaintMeta({ merchant: tx.merchant, txId: tx.id })
                        setComplaintOpen(true)
                      }}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Complaint Draft
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {/* Tab Content: Refund Cases */}
      {tab !== 'duplicates' && tab !== 'failed' && (
        <div className="space-y-4">
          {displayedCases.length === 0 ? (
            <Card className="p-10 text-center">
              <SearchCheck className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm font-bold text-[#0B1F3A]">
                No refund cases in this view
              </p>
              <Button size="sm" className="mt-3" onClick={() => setRefundModalOpen(true)}>
                <Plus className="h-4 w-4" />
                Add Refund Request
              </Button>
            </Card>
          ) : (
            displayedCases.map((rc) => {
              const analysis = analyses.get(rc.id)!
              const stepIdx = REFUND_TIMELINE_ORDER.indexOf(rc.timelineStep)

              return (
                <Card key={rc.id} className="overflow-hidden">
                  <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-start">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-lg font-extrabold text-[#0B1F3A]">
                          {rc.merchant}
                        </h2>
                        <StatusBadge status={rc.status} />
                        <Badge variant="neutral" className="font-mono text-[10px]">
                          {rc.transactionId}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-600">{rc.reason}</p>
                      <p className="text-[11px] text-slate-500">
                        Paid {formatDate(rc.paymentDate)} • {rc.paymentMethod} • Expected refund by{' '}
                        <span className="font-semibold text-[#0B1F3A]">
                          {formatDate(rc.expectedRefundDate)}
                        </span>
                      </p>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-[11px] font-medium text-slate-500">Expected Refund</p>
                        <p className="font-display text-2xl font-extrabold text-[#002970] tabular-nums">
                          {formatINR(rc.expectedRefundAmount)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          deleteRefundCase(rc.id)
                          toast({ title: 'Refund case removed', type: 'info' })
                        }}
                        aria-label={`Delete ${rc.merchant} refund case`}
                        className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* AI Verification Result Box */}
                  <div className="space-y-4 p-5">
                    <div
                      className={`rounded-2xl border p-4 ${
                        analysis.matchStatus === 'matched_completed'
                          ? 'border-emerald-200 bg-emerald-50/60'
                          : analysis.matchStatus === 'matched_processing'
                            ? 'border-sky-200 bg-sky-50/60'
                            : analysis.matchStatus === 'not_found'
                              ? 'border-amber-200 bg-amber-50/70'
                              : 'border-red-200 bg-red-50/60'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {analysis.matchStatus === 'matched_completed' ? (
                            <CheckCircle2 className="h-4 w-4 text-[#0F9D58]" />
                          ) : (
                            <ShieldAlert className="h-4 w-4 text-[#D97706]" />
                          )}
                          <span className="text-xs font-bold text-[#0B1F3A]">
                            AI Verification: {analysis.headline}
                          </span>
                        </div>
                        <Badge variant="default">Confidence: {analysis.confidence}</Badge>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                        {analysis.explanation}
                      </p>
                      <p className="mt-1.5 text-[11px] font-medium text-slate-600">
                        Next step: {analysis.recommendedAction}
                      </p>
                    </div>

                    {/* Interactive 4-Step Timeline */}
                    <div>
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        Refund Timeline (click any step to update status)
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {REFUND_TIMELINE_ORDER.map((step, i) => {
                          const done = i <= stepIdx
                          const current = i === stepIdx
                          return (
                            <button
                              key={step}
                              type="button"
                              onClick={() => handleTimelineClick(rc, step)}
                              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition-all ${
                                current
                                  ? 'border-[#0070E0] bg-[#EBF4FC] text-[#0058B3]'
                                  : done
                                    ? 'border-emerald-200 bg-emerald-50/50 text-[#0B7A43]'
                                    : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
                              }`}
                            >
                              <span className="flex items-center gap-1.5 text-[10px] font-bold uppercase">
                                <span
                                  className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold ${
                                    current
                                      ? 'bg-[#0070E0] text-white'
                                      : done
                                        ? 'bg-[#0F9D58] text-white'
                                        : 'bg-slate-200 text-slate-600'
                                  }`}
                                >
                                  {done ? '✓' : i + 1}
                                </span>
                                Step {i + 1}
                              </span>
                              <span className="text-xs font-bold">{step}</span>
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    {/* Case Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <p className="text-[11px] text-slate-500">
                        {rc.notes ? `Notes: ${rc.notes}` : 'No extra notes attached.'}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {rc.status !== 'Refund Received' && (
                          <Button
                            size="sm"
                            variant="success"
                            onClick={() =>
                              handleTimelineClick(rc, 'Refund Received')
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark Received
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openComplaintForCase(rc)}
                        >
                          <FileText className="h-3.5 w-3.5" />
                          Generate Complaint Draft
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              )
            })
          )}
        </div>
      )}

      {/* Add Refund Request Modal */}
      <Dialog
        open={refundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        title="Add Refund Verification Request"
        description="WalletWise will automatically cross-check your ledger for matching payments, refund credits, mismatches, or duplicates."
        maxWidthClass="max-w-xl"
      >
        <form onSubmit={handleAddRefund} className="space-y-4">
          {formError && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="ref-txid">Transaction ID *</Label>
              <Input
                id="ref-txid"
                placeholder="e.g., TXN-2026-12 or TXN-EXT-123"
                value={transactionId}
                onChange={(e) => setTransactionId(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-merchant">Merchant Name *</Label>
              <Input
                id="ref-merchant"
                placeholder="e.g., Myntra, Swiggy, MakeMyTrip"
                value={merchant}
                onChange={(e) => setMerchant(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-orig-amt">Transaction Amount (₹) *</Label>
              <Input
                id="ref-orig-amt"
                type="number"
                min="1"
                placeholder="e.g., 1651"
                value={originalAmount}
                onChange={(e) => setOriginalAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-exp-amt">Expected Refund Amount (₹)</Label>
              <Input
                id="ref-exp-amt"
                type="number"
                min="1"
                placeholder={originalAmount || 'Same as transaction'}
                value={expectedRefundAmount}
                onChange={(e) => setExpectedRefundAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-pay-date">Payment Date</Label>
              <Input
                id="ref-pay-date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-exp-date">Expected Refund Date</Label>
              <Input
                id="ref-exp-date"
                type="date"
                value={expectedRefundDate}
                onChange={(e) => setExpectedRefundDate(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-status">Status</Label>
              <Select
                id="ref-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as TransactionStatus)}
              >
                {ALL_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ref-method">Payment Method</Label>
              <Select
                id="ref-method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
              >
                {ALL_PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="ref-notes">Reason / Notes</Label>
            <Textarea
              id="ref-notes"
              placeholder="Describe the return, cancellation, or timeout..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="min-h-[75px]"
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setRefundModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Run AI Check &amp; Save</Button>
          </div>
        </form>
      </Dialog>

      {/* AI Complaint Draft Generator Modal */}
      <Dialog
        open={complaintOpen}
        onClose={() => setComplaintOpen(false)}
        title="AI Complaint Draft Generator"
        description="Generated locally with zero external API keys. Edit, copy, or download as a TXT file."
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge variant="sky">
              <Sparkles className="h-3 w-3" />
              Ready for review • {complaintMeta?.merchant}
            </Badge>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant={editingDraft ? 'default' : 'outline'}
                onClick={() => setEditingDraft((e) => !e)}
              >
                <Edit3 className="h-3.5 w-3.5" />
                {editingDraft ? 'Done Editing' : 'Edit Complaint'}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => void handleCopy()}>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied!' : 'Copy Complaint'}
              </Button>
              <Button size="sm" onClick={handleDownload}>
                <Download className="h-3.5 w-3.5" />
                Download TXT
              </Button>
            </div>
          </div>

          {editingDraft ? (
            <Textarea
              value={complaintDraft}
              onChange={(e) => setComplaintDraft(e.target.value)}
              className="min-h-[340px] font-mono text-xs leading-relaxed"
            />
          ) : (
            <pre className="max-h-[380px] overflow-y-auto whitespace-pre-wrap rounded-2xl border border-slate-200 bg-[#F8FBFF] p-4 font-sans text-xs leading-relaxed text-[#0B1F3A]">
              {complaintDraft}
            </pre>
          )}
        </div>
      </Dialog>

      <TransactionModal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        defaultStatus="Pending"
      />
    </div>
  )
}
