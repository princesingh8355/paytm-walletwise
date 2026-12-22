# Paytm WalletWise — AI-Powered Smart Wallet (Hackathon Prototype)

> **"Your money. Your control. Your AI companion."**

Paytm WalletWise is an **independent hackathon prototype** demonstrating how an AI-powered personal wallet can help everyday digital payment users track spending, detect duplicate or unmatched refunds, organize virtual budgets, calculate Safe-to-Spend balances, and draft polite grievance complaints.

> **Disclaimer:** This is NOT an officially launched Paytm product. All balances, transactions, refunds, and merchant offers use **simulated INR demo data** stored locally in your browser (`localStorage`). No real bank accounts, UPI PINs, OTPs, or real financial transfers are used. Real wallet operations require authorized Paytm integrations, RBI authorization, and regulated partner approvals.

---

## Key Features

1. **Login / Welcome Page** — One-click **Demo Account** login, email/password form, create account view, and simulated forgot password flow.
2. **Main Dashboard** — Dynamic simulated wallet balance (`₹18,500`), balance visibility toggle, quick actions (`Add Demo Money`, `View Transactions`, `Track Refund`, `Manage Pockets`), live AI insights, refund alerts, recent transactions, and 3 dynamic Recharts visualizations (Weekly Spending, Income vs Expenses, Spending by Category).
3. **AI Refund & Payment Guardian (Hero Feature)** — *"Never lose track of your money."*
   - Cross-checks refund requests against transaction records.
   - Detects matched credits, processing refunds, amount mismatches, duplicate charges, and unmatched refunds (displays: *"Refund not found in the records you provided. Please verify with your payment provider."*).
   - Interactive 4-step Refund Tracking Timeline (`Payment Made → Refund Requested → Refund Processing → Refund Received`).
   - Built-in **AI Complaint Generator** with Edit, Copy, and Download `.txt` support (works locally without API keys).
4. **AI Spending Tracker** — Full transaction CRUD (add, edit, delete), automatic merchant categorization (e.g., Swiggy → Food, Amazon → Shopping, Uber → Travel, Apollo Pharmacy → Healthcare), search, month/category filters, sorting, and live category bar chart.
5. **Smart Money Pockets** — Virtual budgeting envelopes (not separate bank accounts) with create/edit/delete, `±₹500` allocation controls, direct spend logging synced with transactions, and progress bars.
6. **AI Safe-to-Spend Predictor** — Dynamic formula (`Balance − Upcoming Bills − Planned Commitments − Emergency Reserve`) without double-counting pocket allocations, 7/15/30-day selector, allocation chart, and upcoming bills manager.
7. **Smart Merchant Offers** — 9 clearly labeled demo partner offers prioritized dynamically by the user's top spending categories.
8. **AI Financial Assistant** — Grounded rule-based data-retrieval assistant (both full page and floating slide-over panel) that answers strictly from your live app data.
9. **Settings & Safety** — Profile editor, notification preferences, privacy mask toggle, optional backend LLM proxy toggle, prototype disclosures, **Reset Demo Data**, and logout.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS v4, React Router, Lucide Icons, Recharts, shadcn/ui-style primitives (`src/components/ui/`)
- **Persistence:** `localStorage` (key: `paytm_walletwise_state_v1`), cleanly decoupled behind `WalletContext` for future SQLite/PostgreSQL integration
- **AI Layer:** Deterministic client-side TypeScript engines (`categorizer.ts`, `refundEngine.ts`, `insightsEngine.ts`, `assistantEngine.ts`) — zero paid API keys required
- **Optional Backend:** Node.js + Express (`server/index.js`) with `/api/health` and `/api/assistant` proxy

---

## Demo Account

- **One-click login:** Click **Continue with Demo Account** on the Welcome screen.
- **Email:** `aarav.sharma@walletwise.demo`
- **Password:** `demo1234`

Preloaded with:
- 40+ transactions across 3 months (current month net spending: `₹16,500`)
- 6 income records (current month income: `₹35,000` → Wallet Balance: `₹18,500`)
- 5 upcoming bills (`₹4,000` due within 30 days)
- 5 refund cases (Processing, Completed, Duplicate flagged, Failed/Needs Review, and Unmatched external ID)
- 6 virtual Smart Money Pockets (Emergency Reserve: `₹2,000` → Safe-to-Spend: `₹12,500`)
- 9 simulated merchant offers

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Run the frontend dev server (works fully without any API key)
npm run dev

# 3. Optional: Run the Express backend proxy
cp .env.example .env
npm run server

# 4. Build for production
npm run build
```

---

## Future PostgreSQL Schema Readiness

Core entities in `src/types/index.ts` map 1:1 to relational tables:
- `users` (`id`, `name`, `email`, `phone`, `persona`, `city`)
- `transactions` (`id`, `user_id`, `merchant`, `category`, `amount`, `date`, `status`, `type`, `payment_method`, `pocket_id`, `linked_transaction_id`)
- `incomes` (`id`, `user_id`, `source`, `amount`, `date`, `category`)
- `upcoming_bills` (`id`, `user_id`, `title`, `provider`, `amount`, `due_date`, `is_paid`)
- `refund_cases` (`id`, `user_id`, `transaction_id`, `merchant`, `original_amount`, `expected_refund_amount`, `status`, `timeline_step`)
- `smart_pockets` (`id`, `user_id`, `name`, `category`, `allocated`, `monthly_limit`, `is_emergency_reserve`)
