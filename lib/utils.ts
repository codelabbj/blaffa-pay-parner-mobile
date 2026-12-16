import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format number with spaces every 3 digits (FR / FCFA).
 * Examples: 10000 -> "10 000", "30,029,510" -> "30 029 510", "30029510.00" -> "30 029 510"
 */
export function formatNumberWithSpaces(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return ""
  }

  if (typeof value === "number") {
    if (!Number.isFinite(value)) return ""
    const rounded = Math.round(value)
    const neg = rounded < 0
    const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
    return neg ? `-${digits}` : digits
  }

  const raw = String(value).trim()
  // US thousands: 30,029,510 or 30,029,510.00
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) {
    const n = Math.round(parseFloat(raw.replace(/,/g, "")))
    if (Number.isNaN(n)) return raw
    const neg = n < 0
    const digits = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
    return neg ? `-${digits}` : digits
  }

  // Digits with optional decimal (API "30029510.00") or already spaced
  const cleaned = raw.replace(/\s/g, "").replace(",", ".")
  const m = cleaned.match(/^(-?)(\d+)(?:\.(\d+))?$/)
  if (!m) return raw

  const sign = m[1]
  const intPart = m[2].replace(/\B(?=(\d{3})+(?!\d))/g, " ")
  // Money display: drop trailing .00; keep meaningful decimals if present
  if (m[3] && !/^0+$/.test(m[3])) {
    return `${sign}${intPart}.${m[3]}`
  }
  return `${sign}${intPart}`
}
