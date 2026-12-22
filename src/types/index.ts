export type TransactionCategory =
  | 'Food'
  | 'Groceries'
  | 'Shopping'
  | 'Travel'
  | 'Bills'
  | 'Entertainment'
  | 'Healthcare'
  | 'Education'
  | 'Fuel'
  | 'Other'

export const ALL_CATEGORIES: TransactionCategory[] = [
  'Food',
  'Groceries',
  'Shopping',
  'Travel',
  'Bills',
  'Entertainment',
  'Healthcare',
  'Education',
  'Fuel',
  'Other',
]

export type TransactionStatus =
  | 'Successful'
  | 'Failed'
  | 'Pending'
  | 'Refund Initiated'
  | 'Refund Received'
  | 'Needs Review'

export const ALL_STATUSES: TransactionStatus[] = [
  'Successful',
  'Failed',
  'Pending',
  'Refund Initiated',
  'Refund Received',
  'Needs Review',
]

export type PaymentMethod =
  | 'Wallet Balance'
  | 'UPI (Simulated)'
  | 'Debit Card (Demo)'
  | 'Credit Card (Demo)'
  | 'Net Banking (Demo)'

export const ALL_PAYMENT_METHODS: PaymentMethod[] = [
  'Wallet Balance',
  'UPI (Simulated)',
  'Debit Card (Demo)',
  'Credit Card (Demo)',
  'Net Banking (Demo)',
]

export interface Transaction {
  id: string
  merchant: string
  description: string
  category: TransactionCategory
  amount: number
  date: string // YYYY-MM-DD
  status: TransactionStatus
  type: 'debit' | 'refund_credit'
  paymentMethod: PaymentMethod
  expectedRefundAmount?: number
  expectedRefundDate?: string
  linkedTransactionId?: string
  pocketId?: string
  notes?: string
}

export interface IncomeRecord {
  id: string
  source: string
  amount: number
  date: string // YYYY-MM-DD
  category: 'Salary' | 'Freelance' | 'Scholarship' | 'Demo Top-up' | 'Cashback'
  notes?: string
}

export interface UpcomingBill {
  id: string
  title: string
  provider: string
  amount: number
  dueDate: string // YYYY-MM-DD
  category: TransactionCategory
  isPaid: boolean
  isPlannedCommitment?: boolean
}

export type RefundTimelineStep =
  | 'Payment Made'
  | 'Refund Requested'
  | 'Refund Processing'
  | 'Refund Received'

export interface RefundCase {
  id: string
  transactionId: string
  merchant: string
  originalAmount: number
  expectedRefundAmount: number
  receivedRefundAmount?: number
  paymentDate: string
  refundRequestDate: string
  expectedRefundDate: string
  paymentMethod: PaymentMethod
  status: TransactionStatus
  timelineStep: RefundTimelineStep
  reason: string
  notes?: string
}

export interface SmartPocket {
  id: string
  name: string
  category: TransactionCategory | 'Emergency' | 'Rent' | 'Savings'
  allocated: number
  directSpent: number
  monthlyLimit?: number
  color: string
  isEmergencyReserve?: boolean
}

export interface MerchantOffer {
  id: string
  merchant: string
  category: TransactionCategory
  title: string
  description: string
  discountLabel: string
  minSpend: number
  validUntil: string
  code: string
  redeemed: boolean
}

export interface UserProfile {
  name: string
  email: string
  phone: string
  persona: 'Student' | 'Salaried Professional' | 'Freelancer' | 'Family'
  city: string
  isDemo: boolean
}

export interface AppSettings {
  hideBalance: boolean
  notifyUpcomingBills: boolean
  notifyRefundChanges: boolean
  notifyUnusualSpending: boolean
  notifyBudgetLimits: boolean
  emergencyReserveOverride?: number
  plannedExtraCommitments: number
  privacyMaskMerchantIds: boolean
  aiMode: 'local-rules' | 'optional-llm'
}

export interface AppNotification {
  id: string
  title: string
  message: string
  type: 'bill' | 'refund' | 'spending' | 'budget' | 'info'
  date: string
  read: boolean
  link?: string
}

export interface RefundAnalysisResult {
  caseId: string
  matchedOriginal?: Transaction
  matchedRefundCredit?: Transaction
  matchStatus:
    | 'matched_completed'
    | 'matched_processing'
    | 'amount_mismatch'
    | 'duplicate_detected'
    | 'not_found'
  confidence: 'High' | 'Medium' | 'Low'
  headline: string
  explanation: string
  recommendedAction: string
  duplicateTransactions: Transaction[]
}

export interface DuplicateGroup {
  key: string
  merchant: string
  amount: number
  transactions: Transaction[]
  reason: string
}

export interface AIInsight {
  id: string
  title: string
  message: string
  severity: 'positive' | 'info' | 'warning' | 'alert'
  metric?: string
  category?: TransactionCategory
  actionLabel?: string
  actionPath?: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  sourceLabel?: string
  highlights?: { label: string; value: string }[]
}

export interface WalletState {
  isAuthenticated: boolean
  user: UserProfile
  transactions: Transaction[]
  incomes: IncomeRecord[]
  bills: UpcomingBill[]
  refundCases: RefundCase[]
  pockets: SmartPocket[]
  offers: MerchantOffer[]
  settings: AppSettings
  notifications: AppNotification[]
  assistantMessages: ChatMessage[]
}
