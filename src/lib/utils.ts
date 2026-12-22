import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe)
}

export function formatShortINR(amount: number): string {
  if (Math.abs(amount) >= 100000) {
    return `₹${(amount / 100000).toFixed(1)}L`
  }
  if (Math.abs(amount) >= 1000) {
    const k = amount / 1000
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`
  }
  return `₹${Math.round(amount)}`
}

export function formatDate(isoDate: string): string {
  if (!isoDate) return '—'
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return '—'
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export function daysBetween(a: string, b: string): number {
  const dateA = new Date(a.length === 10 ? `${a}T00:00:00` : a).getTime()
  const dateB = new Date(b.length === 10 ? `${b}T00:00:00` : b).getTime()
  if (Number.isNaN(dateA) || Number.isNaN(dateB)) return 999
  return Math.round(Math.abs(dateA - dateB) / (1000 * 60 * 60 * 24))
}

export function daysFromToday(isoDate: string): number {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00` : isoDate)
  target.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
}

export function generateId(prefix: string): string {
  const rand = Math.floor(10000 + Math.random() * 90000)
  const ts = Date.now().toString(36).slice(-4).toUpperCase()
  return `${prefix}-${ts}${rand}`
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7) // YYYY-MM
}

export function getCurrentMonthKey(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

export function getRelativeMonthKey(offsetMonths: number): string {
  const now = new Date()
  const d = new Date(now.getFullYear(), now.getMonth() + offsetMonths, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function getMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  if (!y || !m) return monthKey
  return new Date(y, m - 1, 1).toLocaleDateString('en-IN', {
    month: 'short',
    year: '2-digit',
  })
}

export function toISODate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function downloadTextFile(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
