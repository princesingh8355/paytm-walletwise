import * as React from 'react'
import type {
  AppSettings,
  ChatMessage,
  IncomeRecord,
  RefundCase,
  RefundTimelineStep,
  SmartPocket,
  Transaction,
  TransactionStatus,
  UpcomingBill,
  UserProfile,
  WalletState,
} from '@/types'
import { createDemoState } from '@/data/demoData'
import { buildDerivedNotifications } from '@/lib/insightsEngine'
import { answerFinancialQuestion } from '@/lib/assistantEngine'
import { generateId, toISODate } from '@/lib/utils'

const STORAGE_KEY = 'paytm_walletwise_state_v1'

function loadInitialState(): WalletState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as WalletState
      if (parsed && Array.isArray(parsed.transactions) && Array.isArray(parsed.pockets)) {
        return parsed
      }
    }
  } catch {
    // Fallback to clean demo state if localStorage is unavailable or corrupted
  }
  return createDemoState()
}

interface WalletContextValue {
  state: WalletState
  // Auth
  loginDemo: () => void
  loginWithEmail: (email: string, name?: string) => void
  logout: () => void
  updateUser: (patch: Partial<UserProfile>) => void
  // Balance / Income
  addDemoMoney: (amount: number, source?: string) => void
  // Transactions
  addTransaction: (tx: Omit<Transaction, 'id'> & { id?: string }) => Transaction
  updateTransaction: (id: string, patch: Partial<Transaction>) => void
  deleteTransaction: (id: string) => void
  // Refund Cases
  addRefundCase: (rc: Omit<RefundCase, 'id'>) => RefundCase
  updateRefundStatus: (id: string, status: TransactionStatus, timelineStep: RefundTimelineStep, receivedAmount?: number) => void
  deleteRefundCase: (id: string) => void
  // Pockets
  addPocket: (pocket: Omit<SmartPocket, 'id'>) => SmartPocket
  updatePocket: (id: string, patch: Partial<SmartPocket>) => void
  deletePocket: (id: string) => void
  adjustPocketAllocation: (id: string, delta: number) => void
  recordPocketSpend: (id: string, amount: number, note?: string) => void
  // Bills
  addBill: (bill: Omit<UpcomingBill, 'id'>) => UpcomingBill
  toggleBillPaid: (id: string) => void
  deleteBill: (id: string) => void
  // Offers
  redeemOffer: (id: string) => void
  // Settings & Notifications
  updateSettings: (patch: Partial<AppSettings>) => void
  toggleHideBalance: () => void
  markAllNotificationsRead: () => void
  // AI Assistant
  askAssistant: (question: string) => Promise<void>
  clearAssistantHistory: () => void
  // Reset
  resetDemoData: () => void
}

const WalletContext = React.createContext<WalletContextValue | undefined>(undefined)

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<WalletState>(loadInitialState)

  // Persist every state change cleanly to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state])

  // Keep derived notifications updated when core financial records change
  const derivedNotifications = React.useMemo(
    () =>
      buildDerivedNotifications(
        state.bills,
        state.refundCases,
        state.transactions,
        state.pockets,
      ),
    [state.bills, state.refundCases, state.transactions, state.pockets],
  )

  const stateWithNotifs = React.useMemo<WalletState>(() => {
    const readIds = new Set(
      state.notifications.filter((n) => n.read).map((n) => n.id),
    )
    const merged = derivedNotifications.map((n) => ({
      ...n,
      read: readIds.has(n.id),
    }))
    return { ...state, notifications: merged }
  }, [state, derivedNotifications])

  const loginDemo = React.useCallback(() => {
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
    }))
  }, [])

  const loginWithEmail = React.useCallback((email: string, name?: string) => {
    const cleanName =
      name?.trim() ||
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase()) ||
      'Demo User'
    setState((prev) => ({
      ...prev,
      isAuthenticated: true,
      user: {
        ...prev.user,
        email: email.trim(),
        name: cleanName,
        isDemo: true,
      },
    }))
  }, [])

  const logout = React.useCallback(() => {
    setState((prev) => ({ ...prev, isAuthenticated: false }))
  }, [])

  const updateUser = React.useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => ({ ...prev, user: { ...prev.user, ...patch } }))
  }, [])

  const addDemoMoney = React.useCallback((amount: number, source = 'Demo Wallet Top-up') => {
    if (!Number.isFinite(amount) || amount <= 0) return
    const record: IncomeRecord = {
      id: generateId('INC'),
      source,
      amount: Math.round(amount),
      date: toISODate(new Date()),
      category: 'Demo Top-up',
      notes: 'Simulated money added for hackathon demo (no real funds).',
    }
    setState((prev) => ({ ...prev, incomes: [record, ...prev.incomes] }))
  }, [])

  const addTransaction = React.useCallback(
    (tx: Omit<Transaction, 'id'> & { id?: string }): Transaction => {
      const created: Transaction = {
        ...tx,
        id: tx.id?.trim() || generateId('TXN'),
      }
      setState((prev) => ({ ...prev, transactions: [created, ...prev.transactions] }))
      return created
    },
    [],
  )

  const updateTransaction = React.useCallback(
    (id: string, patch: Partial<Transaction>) => {
      setState((prev) => ({
        ...prev,
        transactions: prev.transactions.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      }))
    },
    [],
  )

  const deleteTransaction = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }))
  }, [])

  const addRefundCase = React.useCallback((rc: Omit<RefundCase, 'id'>): RefundCase => {
    const created: RefundCase = { ...rc, id: generateId('REF') }
    setState((prev) => ({ ...prev, refundCases: [created, ...prev.refundCases] }))
    return created
  }, [])

  const updateRefundStatus = React.useCallback(
    (
      id: string,
      status: TransactionStatus,
      timelineStep: RefundTimelineStep,
      receivedAmount?: number,
    ) => {
      setState((prev) => {
        const target = prev.refundCases.find((r) => r.id === id)
        const updatedCases = prev.refundCases.map((r) =>
          r.id === id
            ? {
                ...r,
                status,
                timelineStep,
                receivedRefundAmount:
                  receivedAmount !== undefined ? receivedAmount : r.receivedRefundAmount,
              }
            : r,
        )

        let updatedTransactions = prev.transactions
        if (target && status === 'Refund Received') {
          const alreadyHasCredit = prev.transactions.some(
            (t) => t.type === 'refund_credit' && t.linkedTransactionId === target.transactionId,
          )
          if (!alreadyHasCredit) {
            const creditTx: Transaction = {
              id: generateId('RFD'),
              merchant: target.merchant,
              description: `Refund received for ${target.transactionId}`,
              category:
                prev.transactions.find((t) => t.id === target.transactionId)?.category ??
                'Other',
              amount: receivedAmount ?? target.expectedRefundAmount,
              date: toISODate(new Date()),
              status: 'Refund Received',
              type: 'refund_credit',
              paymentMethod: target.paymentMethod,
              linkedTransactionId: target.transactionId,
              notes: 'Auto-created when refund case was marked Refund Received.',
            }
            updatedTransactions = [creditTx, ...prev.transactions]
          }
        }

        return {
          ...prev,
          refundCases: updatedCases,
          transactions: updatedTransactions,
        }
      })
    },
    [],
  )

  const deleteRefundCase = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      refundCases: prev.refundCases.filter((r) => r.id !== id),
    }))
  }, [])

  const addPocket = React.useCallback((pocket: Omit<SmartPocket, 'id'>): SmartPocket => {
    const created: SmartPocket = { ...pocket, id: generateId('pkt') }
    setState((prev) => ({ ...prev, pockets: [...prev.pockets, created] }))
    return created
  }, [])

  const updatePocket = React.useCallback((id: string, patch: Partial<SmartPocket>) => {
    setState((prev) => ({
      ...prev,
      pockets: prev.pockets.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }))
  }, [])

  const deletePocket = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      pockets: prev.pockets.filter((p) => p.id !== id),
    }))
  }, [])

  const adjustPocketAllocation = React.useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      pockets: prev.pockets.map((p) =>
        p.id === id ? { ...p, allocated: Math.max(0, p.allocated + delta) } : p,
      ),
    }))
  }, [])

  const recordPocketSpend = React.useCallback(
    (id: string, amount: number, note?: string) => {
      if (!Number.isFinite(amount) || amount <= 0) return
      setState((prev) => {
        const pocket = prev.pockets.find((p) => p.id === id)
        if (!pocket) return prev
        const txCategory =
          pocket.category === 'Emergency' ||
          pocket.category === 'Rent' ||
          pocket.category === 'Savings'
            ? 'Other'
            : pocket.category
        const tx: Transaction = {
          id: generateId('TXN'),
          merchant: note?.trim() || `${pocket.name} Expense`,
          description: `Recorded from ${pocket.name} virtual pocket`,
          category: txCategory,
          amount: Math.round(amount),
          date: toISODate(new Date()),
          status: 'Successful',
          type: 'debit',
          paymentMethod: 'Wallet Balance',
          pocketId: pocket.id,
        }
        return { ...prev, transactions: [tx, ...prev.transactions] }
      })
    },
    [],
  )

  const addBill = React.useCallback((bill: Omit<UpcomingBill, 'id'>): UpcomingBill => {
    const created: UpcomingBill = { ...bill, id: generateId('BILL') }
    setState((prev) => ({ ...prev, bills: [...prev.bills, created] }))
    return created
  }, [])

  const toggleBillPaid = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === id ? { ...b, isPaid: !b.isPaid } : b)),
    }))
  }, [])

  const deleteBill = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
    }))
  }, [])

  const redeemOffer = React.useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) => (o.id === id ? { ...o, redeemed: true } : o)),
    }))
  }, [])

  const updateSettings = React.useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
  }, [])

  const toggleHideBalance = React.useCallback(() => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, hideBalance: !prev.settings.hideBalance },
    }))
  }, [])

  const markAllNotificationsRead = React.useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: derivedNotifications.map((n) => ({ ...n, read: true })),
    }))
  }, [derivedNotifications])

  const askAssistant = React.useCallback(
    async (question: string) => {
      const trimmed = question.trim()
      if (!trimmed) return

      const userMsg: ChatMessage = {
        id: generateId('MSG'),
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      }

      setState((prev) => ({
        ...prev,
        assistantMessages: [...prev.assistantMessages, userMsg],
      }))

      // Attempt optional backend LLM endpoint only if enabled, with seamless local fallback
      if (state.settings.aiMode === 'optional-llm') {
        try {
          const res = await fetch('/api/assistant', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              question: trimmed,
              summaryContext: {
                transactionCount: state.transactions.length,
                refundCases: state.refundCases,
              },
            }),
          })
          if (res.ok) {
            const data = (await res.json()) as { answer?: string; source?: string }
            if (data.answer) {
              setState((prev) => ({
                ...prev,
                assistantMessages: [
                  ...prev.assistantMessages,
                  {
                    id: generateId('MSG'),
                    role: 'assistant',
                    content: data.answer!,
                    sourceLabel: data.source ?? 'Optional Backend LLM',
                    timestamp: new Date().toISOString(),
                  },
                ],
              }))
              return
            }
          }
        } catch {
          // Gracefully fall back to local grounded rule engine
        }
      }

      const localReply = answerFinancialQuestion(trimmed, state)
      const botMsg: ChatMessage = {
        ...localReply,
        id: generateId('MSG'),
        timestamp: new Date().toISOString(),
      }
      setState((prev) => ({
        ...prev,
        assistantMessages: [...prev.assistantMessages, botMsg],
      }))
    },
    [state],
  )

  const clearAssistantHistory = React.useCallback(() => {
    setState((prev) => ({
      ...prev,
      assistantMessages: [
        {
          id: generateId('MSG'),
          role: 'assistant',
          content:
            'Conversation cleared. Ask me anything about your recorded WalletWise demo data!',
          sourceLabel: 'Local Rule Engine • Live Wallet Data',
          timestamp: new Date().toISOString(),
        },
      ],
    }))
  }, [])

  const resetDemoData = React.useCallback(() => {
    const fresh = createDemoState()
    fresh.isAuthenticated = true
    setState(fresh)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
    } catch {
      // Ignore
    }
  }, [])

  return (
    <WalletContext.Provider
      value={{
        state: stateWithNotifs,
        loginDemo,
        loginWithEmail,
        logout,
        updateUser,
        addDemoMoney,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        addRefundCase,
        updateRefundStatus,
        deleteRefundCase,
        addPocket,
        updatePocket,
        deletePocket,
        adjustPocketAllocation,
        recordPocketSpend,
        addBill,
        toggleBillPaid,
        deleteBill,
        redeemOffer,
        updateSettings,
        toggleHideBalance,
        markAllNotificationsRead,
        askAssistant,
        clearAssistantHistory,
        resetDemoData,
      }}
    >
      {children}
    </WalletContext.Provider>
  )
}

export function useWallet(): WalletContextValue {
  const ctx = React.useContext(WalletContext)
  if (!ctx) throw new Error('useWallet must be used within WalletProvider')
  return ctx
}
