import * as React from 'react'
import {
  Info,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  WalletCards,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/controls'
import { Dialog } from '@/components/ui/dialog'
import { Input, Label, Select } from '@/components/ui/input'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import { calculateWalletSummary, getPocketSpent } from '@/lib/insightsEngine'
import { formatINR } from '@/lib/utils'
import { ALL_CATEGORIES, type SmartPocket } from '@/types'

const POCKET_COLORS = ['#0070E0', '#00BAF2', '#002970', '#0F9D58', '#0D9488', '#D97706', '#DC2626']

export function SmartPocketsPage() {
  const {
    state,
    addPocket,
    updatePocket,
    deletePocket,
    adjustPocketAllocation,
    recordPocketSpend,
  } = useWallet()
  const { toast } = useToast()

  const [createOpen, setCreateOpen] = React.useState(false)
  const [editing, setEditing] = React.useState<SmartPocket | null>(null)
  const [spendPocket, setSpendPocket] = React.useState<SmartPocket | null>(null)

  const [name, setName] = React.useState('')
  const [category, setCategory] = React.useState<SmartPocket['category']>('Food')
  const [allocated, setAllocated] = React.useState('2000')
  const [monthlyLimit, setMonthlyLimit] = React.useState('2000')
  const [color, setColor] = React.useState('#0070E0')
  const [isEmergency, setIsEmergency] = React.useState(false)

  const [spendAmount, setSpendAmount] = React.useState('')
  const [spendNote, setSpendNote] = React.useState('')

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

  const openNew = () => {
    setEditing(null)
    setName('')
    setCategory('Food')
    setAllocated('2000')
    setMonthlyLimit('2000')
    setColor('#0070E0')
    setIsEmergency(false)
    setCreateOpen(true)
  }

  const openEdit = (p: SmartPocket) => {
    setEditing(p)
    setName(p.name)
    setCategory(p.category)
    setAllocated(String(p.allocated))
    setMonthlyLimit(p.monthlyLimit ? String(p.monthlyLimit) : '')
    setColor(p.color)
    setIsEmergency(Boolean(p.isEmergencyReserve))
    setCreateOpen(true)
  }

  const handleSavePocket = (e: React.FormEvent) => {
    e.preventDefault()
    const allocNum = Math.max(0, Math.round(Number(allocated) || 0))
    if (!name.trim()) return
    const limitNum = monthlyLimit ? Math.max(0, Math.round(Number(monthlyLimit))) : undefined

    if (editing) {
      updatePocket(editing.id, {
        name: name.trim(),
        category,
        allocated: allocNum,
        monthlyLimit: limitNum,
        color,
        isEmergencyReserve: isEmergency,
      })
      toast({
        title: 'Pocket updated',
        description: `${name.trim()} allocation set to ${formatINR(allocNum)}.`,
        type: 'success',
      })
    } else {
      addPocket({
        name: name.trim(),
        category,
        allocated: allocNum,
        directSpent: 0,
        monthlyLimit: limitNum,
        color,
        isEmergencyReserve: isEmergency,
      })
      toast({
        title: 'Smart pocket created',
        description: `Virtual budget "${name.trim()}" (${formatINR(allocNum)}) added.`,
        type: 'success',
      })
    }
    setCreateOpen(false)
  }

  const handleRecordSpend = (e: React.FormEvent) => {
    e.preventDefault()
    if (!spendPocket) return
    const amt = Number(spendAmount)
    if (!Number.isFinite(amt) || amt <= 0) return
    recordPocketSpend(spendPocket.id, amt, spendNote)
    toast({
      title: 'Pocket expense recorded',
      description: `${formatINR(amt)} logged under ${spendPocket.name} and synced to Spending Tracker.`,
      type: 'success',
    })
    setSpendPocket(null)
    setSpendAmount('')
    setSpendNote('')
  }

  const totalSpentInPockets = state.pockets.reduce(
    (sum, p) => sum + getPocketSpent(p, state.transactions),
    0,
  )

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            Smart Money Pockets
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Organize your budget into virtual envelopes with progress tracking.
          </p>
        </div>
        <Button id="btn-create-pocket" onClick={openNew}>
          <Plus className="h-4 w-4" />
          Create Pocket
        </Button>
      </div>

      {/* Important Virtual Disclaimer */}
      <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-[#EBF4FC]/70 p-4 text-xs leading-relaxed text-[#004A99]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#0070E0]" />
        <div>
          <span className="font-bold">Virtual Budgeting Tags Only:</span> Smart Pockets are
          planning categories — not separate bank accounts or stored wallet balances. No real
          money is moved or locked when allocating simulated amounts.
        </div>
      </div>

      {/* Overview Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Wallet Balance (Simulated)</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0B1F3A] tabular-nums">
            {formatINR(summary.walletBalance)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Total Allocated to Pockets</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#0070E0] tabular-nums">
            {formatINR(summary.totalAllocatedPockets)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Across {state.pockets.length} active pocket(s)
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs font-semibold text-slate-500">Spent From Pockets (This Month)</p>
          <p className="mt-2 font-display text-2xl font-extrabold text-[#002970] tabular-nums">
            {formatINR(totalSpentInPockets)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">
            Remaining: {formatINR(Math.max(0, summary.totalAllocatedPockets - totalSpentInPockets))}
          </p>
        </Card>
      </section>

      {/* Pockets Grid */}
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {state.pockets.map((pocket) => {
          const spent = getPocketSpent(pocket, state.transactions)
          const remaining = pocket.allocated - spent
          const pct = pocket.allocated > 0 ? Math.round((spent / pocket.allocated) * 100) : 0
          const isOver = remaining < 0

          return (
            <Card key={pocket.id} className="flex flex-col justify-between card-shadow-hover">
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white"
                      style={{ backgroundColor: pocket.color }}
                    >
                      {pocket.isEmergencyReserve ? (
                        <ShieldCheck className="h-5 w-5" />
                      ) : (
                        <WalletCards className="h-5 w-5" />
                      )}
                    </span>
                    <div>
                      <CardTitle className="flex items-center gap-1.5">
                        {pocket.name}
                      </CardTitle>
                      <CardDescription>{pocket.category}</CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5">
                    <button
                      type="button"
                      onClick={() => openEdit(pocket)}
                      aria-label={`Edit ${pocket.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-[#0070E0]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deletePocket(pocket.id)
                        toast({
                          title: 'Pocket deleted',
                          description: `Removed ${pocket.name} virtual budget.`,
                          type: 'info',
                        })
                      }}
                      aria-label={`Delete ${pocket.name}`}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-[#DC2626]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-baseline justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-slate-500">Allocated</p>
                    <p className="font-display text-xl font-extrabold text-[#0B1F3A] tabular-nums">
                      {formatINR(pocket.allocated)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] font-medium text-slate-500">Remaining</p>
                    <p
                      className={`font-display text-lg font-bold tabular-nums ${
                        isOver ? 'text-[#DC2626]' : 'text-[#0F9D58]'
                      }`}
                    >
                      {formatINR(remaining)}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-600">
                      Spent: <strong className="tabular-nums">{formatINR(spent)}</strong>
                    </span>
                    <Badge variant={isOver ? 'danger' : pct >= 80 ? 'warning' : 'neutral'}>
                      {pct}% used
                    </Badge>
                  </div>
                  <Progress
                    value={spent}
                    max={pocket.allocated || 1}
                    barClassName={
                      isOver
                        ? 'bg-[#DC2626]'
                        : pct >= 80
                          ? 'bg-[#D97706]'
                          : 'bg-[#0070E0]'
                    }
                  />
                  {pocket.isEmergencyReserve && (
                    <p className="text-[10px] font-semibold text-[#0F9D58]">
                      Linked as Emergency Reserve in Safe-to-Spend (no double-counting).
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      adjustPocketAllocation(pocket.id, -500)
                      toast({ title: `Removed ₹500 allocation from ${pocket.name}`, type: 'info' })
                    }}
                    disabled={pocket.allocated <= 0}
                  >
                    <Minus className="h-3.5 w-3.5" />
                    ₹500
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      adjustPocketAllocation(pocket.id, 500)
                      toast({ title: `Allocated +₹500 to ${pocket.name}`, type: 'success' })
                    }}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    ₹500
                  </Button>
                  <Button
                    size="sm"
                    className="ml-auto"
                    onClick={() => {
                      setSpendPocket(pocket)
                      setSpendAmount('')
                      setSpendNote('')
                    }}
                  >
                    Record Spend
                  </Button>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </section>

      {/* Create / Edit Pocket Modal */}
      <Dialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={editing ? 'Edit Smart Pocket' : 'Create Smart Pocket'}
        description="Set up a virtual budgeting envelope for monthly expenses."
      >
        <form onSubmit={handleSavePocket} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pkt-name">Pocket Name *</Label>
            <Input
              id="pkt-name"
              placeholder="e.g., Rent, Groceries, Savings"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="pkt-cat">Category</Label>
              <Select
                id="pkt-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as SmartPocket['category'])}
              >
                {ALL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="Emergency">Emergency</option>
                <option value="Rent">Rent</option>
                <option value="Savings">Savings</option>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pkt-alloc">Allocated Amount (₹)</Label>
              <Input
                id="pkt-alloc"
                type="number"
                min="0"
                value={allocated}
                onChange={(e) => setAllocated(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pkt-limit">Optional Monthly Budget Limit (₹)</Label>
            <Input
              id="pkt-limit"
              type="number"
              min="0"
              value={monthlyLimit}
              onChange={(e) => setMonthlyLimit(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Color Theme</Label>
            <div className="flex gap-2">
              {POCKET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`h-7 w-7 rounded-full border-2 transition-transform ${
                    color === c ? 'scale-110 border-[#0B1F3A]' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={isEmergency}
              onChange={(e) => setIsEmergency(e.target.checked)}
              className="rounded border-slate-300"
            />
            Count this pocket as Emergency Reserve in Safe-to-Spend
          </label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editing ? 'Save Pocket' : 'Create Pocket'}</Button>
          </div>
        </form>
      </Dialog>

      {/* Record Spend from Pocket Modal */}
      <Dialog
        open={Boolean(spendPocket)}
        onClose={() => setSpendPocket(null)}
        title={`Record Spend — ${spendPocket?.name ?? ''}`}
        description="Creates a debit transaction assigned to this virtual pocket and updates all charts."
      >
        <form onSubmit={handleRecordSpend} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="sp-amt">Amount (₹) *</Label>
            <Input
              id="sp-amt"
              type="number"
              min="1"
              placeholder="e.g., 250"
              value={spendAmount}
              onChange={(e) => setSpendAmount(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sp-note">Merchant / Note</Label>
            <Input
              id="sp-note"
              placeholder="e.g., Metro recharge or Swiggy lunch"
              value={spendNote}
              onChange={(e) => setSpendNote(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button variant="outline" onClick={() => setSpendPocket(null)}>
              Cancel
            </Button>
            <Button type="submit">Log Pocket Expense</Button>
          </div>
        </form>
      </Dialog>
    </div>
  )
}
