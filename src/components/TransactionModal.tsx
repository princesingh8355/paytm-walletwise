import * as React from 'react'
import { Sparkles } from 'lucide-react'
import { Dialog } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input, Label, Select, Textarea } from '@/components/ui/input'
import { categorizeTransaction } from '@/lib/categorizer'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import {
  ALL_CATEGORIES,
  ALL_PAYMENT_METHODS,
  ALL_STATUSES,
  type PaymentMethod,
  type Transaction,
  type TransactionCategory,
  type TransactionStatus,
} from '@/types'
import { toISODate } from '@/lib/utils'

interface TransactionModalProps {
  open: boolean
  onClose: () => void
  editing?: Transaction | null
  defaultStatus?: TransactionStatus
}

export function TransactionModal({
  open,
  onClose,
  editing,
  defaultStatus = 'Successful',
}: TransactionModalProps) {
  const { state, addTransaction, updateTransaction } = useWallet()
  const { toast } = useToast()

  const [txId, setTxId] = React.useState('')
  const [merchant, setMerchant] = React.useState('')
  const [description, setDescription] = React.useState('')
  const [amount, setAmount] = React.useState('')
  const [date, setDate] = React.useState(toISODate(new Date()))
  const [category, setCategory] = React.useState<TransactionCategory>('Food')
  const [categoryLocked, setCategoryLocked] = React.useState(false)
  const [status, setStatus] = React.useState<TransactionStatus>(defaultStatus)
  const [paymentMethod, setPaymentMethod] = React.useState<PaymentMethod>('Wallet Balance')
  const [expectedRefundAmount, setExpectedRefundAmount] = React.useState('')
  const [expectedRefundDate, setExpectedRefundDate] = React.useState('')
  const [pocketId, setPocketId] = React.useState('')
  const [notes, setNotes] = React.useState('')
  const [error, setError] = React.useState('')

  React.useEffect(() => {
    if (!open) return
    setError('')
    if (editing) {
      setTxId(editing.id)
      setMerchant(editing.merchant)
      setDescription(editing.description)
      setAmount(String(editing.amount))
      setDate(editing.date)
      setCategory(editing.category)
      setCategoryLocked(true)
      setStatus(editing.status)
      setPaymentMethod(editing.paymentMethod)
      setExpectedRefundAmount(
        editing.expectedRefundAmount ? String(editing.expectedRefundAmount) : '',
      )
      setExpectedRefundDate(editing.expectedRefundDate ?? '')
      setPocketId(editing.pocketId ?? '')
      setNotes(editing.notes ?? '')
    } else {
      setTxId('')
      setMerchant('')
      setDescription('')
      setAmount('')
      setDate(toISODate(new Date()))
      setCategory('Other')
      setCategoryLocked(false)
      setStatus(defaultStatus)
      setPaymentMethod('UPI (Simulated)')
      setExpectedRefundAmount('')
      setExpectedRefundDate('')
      setPocketId('')
      setNotes('')
    }
  }, [open, editing, defaultStatus])

  const suggestion = React.useMemo(
    () => categorizeTransaction(merchant, description),
    [merchant, description],
  )

  React.useEffect(() => {
    if (!editing && !categoryLocked && merchant.trim().length >= 2) {
      if (suggestion.confidence !== 'Low') {
        setCategory(suggestion.category)
      }
    }
  }, [suggestion, editing, categoryLocked, merchant])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const numAmount = Number(amount)
    if (!merchant.trim()) {
      setError('Please enter a merchant name.')
      return
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      setError('Please enter a valid positive amount in INR.')
      return
    }
    if (!date) {
      setError('Please choose a transaction date.')
      return
    }

    const payload = {
      merchant: merchant.trim(),
      description: description.trim() || `${merchant.trim()} payment`,
      category,
      amount: Math.round(numAmount),
      date,
      status,
      type: editing?.type ?? ('debit' as const),
      paymentMethod,
      expectedRefundAmount: expectedRefundAmount
        ? Math.round(Number(expectedRefundAmount))
        : undefined,
      expectedRefundDate: expectedRefundDate || undefined,
      pocketId: pocketId || undefined,
      notes: notes.trim() || undefined,
    }

    if (editing) {
      updateTransaction(editing.id, payload)
      toast({
        title: 'Transaction updated',
        description: `${payload.merchant} (₹${payload.amount.toLocaleString('en-IN')}) saved.`,
        type: 'success',
      })
    } else {
      addTransaction({ ...payload, id: txId.trim() || undefined })
      toast({
        title: 'Transaction added',
        description: `Auto-categorized under ${payload.category}. Charts & balance updated.`,
        type: 'success',
      })
    }
    onClose()
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={editing ? 'Edit Transaction' : 'Add Transaction (Demo)'}
      description="Changes update your simulated wallet balance, charts, insights, and pocket totals immediately."
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-[#B91C1C]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="tx-merchant">Merchant Name *</Label>
            <Input
              id="tx-merchant"
              placeholder="e.g., Swiggy, Amazon, Uber"
              value={merchant}
              onChange={(e) => setMerchant(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-amount">Amount (₹) *</Label>
            <Input
              id="tx-amount"
              type="number"
              min="1"
              step="1"
              placeholder="e.g., 450"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-date">Transaction Date *</Label>
            <Input
              id="tx-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-id">Transaction ID (optional)</Label>
            <Input
              id="tx-id"
              placeholder="Auto-generated if empty"
              value={txId}
              disabled={Boolean(editing)}
              onChange={(e) => setTxId(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="tx-category">Category</Label>
              {suggestion.matchedKeyword && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#0070E0]">
                  <Sparkles className="h-2.5 w-2.5" />
                  AI: {suggestion.category}
                </span>
              )}
            </div>
            <Select
              id="tx-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as TransactionCategory)
                setCategoryLocked(true)
              }}
            >
              {ALL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="tx-status">Status</Label>
            <Select
              id="tx-status"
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
            <Label htmlFor="tx-method">Payment Method</Label>
            <Select
              id="tx-method"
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

          <div className="space-y-1.5">
            <Label htmlFor="tx-pocket">Assign to Smart Pocket</Label>
            <Select
              id="tx-pocket"
              value={pocketId}
              onChange={(e) => setPocketId(e.target.value)}
            >
              <option value="">None (unassigned)</option>
              {state.pockets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="tx-desc">Description</Label>
          <Input
            id="tx-desc"
            placeholder="e.g., Dinner order, office cab ride"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        {(status === 'Refund Initiated' ||
          status === 'Needs Review' ||
          status === 'Refund Received') && (
          <div className="grid grid-cols-1 gap-3.5 rounded-xl border border-sky-200 bg-sky-50/50 p-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="tx-exp-ref-amt">Expected Refund Amount (₹)</Label>
              <Input
                id="tx-exp-ref-amt"
                type="number"
                min="0"
                placeholder={amount || '0'}
                value={expectedRefundAmount}
                onChange={(e) => setExpectedRefundAmount(e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tx-exp-ref-date">Expected Refund Date</Label>
              <Input
                id="tx-exp-ref-date"
                type="date"
                value={expectedRefundDate}
                onChange={(e) => setExpectedRefundDate(e.target.value)}
              />
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="tx-notes">Notes (optional)</Label>
          <Textarea
            id="tx-notes"
            placeholder="Reference number, return ID, or reminder..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="min-h-[70px]"
          />
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">
            {editing ? 'Save Changes' : 'Add Transaction'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
