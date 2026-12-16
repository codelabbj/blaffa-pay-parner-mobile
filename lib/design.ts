/** Design tokens — Blaffa Pay Partners (PDF + cahier client). Couleurs de marque = release. */
import { BRAND } from "./brand"

const C = BRAND.colors

export const BP = {
  navy: C.navy,
  bg: C.bg,
  card: "#FFFFFF",
  /** Vert succès / montants (toutes releases) */
  green: "#0E9F6E",
  /** Boutons principaux (Blaffa : vert, TurainCash : or) */
  primary: C.primary,
  red: "#E5484D",
  /** Accent de la release (Blaffa : bleu) */
  blue: C.accent,
  amber: "#C77A08",
  violet: "#7C3AED",
  text: "#0F1B2D",
  muted: "#74839A",
  border: "#E6ECF4",
  radius: 18,
  /** Logo B sur login / menu */
  logoBlue: C.accent,
} as const

/** rgba() de l'accent / primaire de la release. */
export const accentA = (alpha: number) => `rgba(${C.accentRgb}, ${alpha})`
export const primaryA = (alpha: number) => `rgba(${C.primaryRgb}, ${alpha})`

export const NICKNAME_STORAGE_KEY = "blaffa_partner_nickname"

export function getStoredNickname(userUid?: string): string | null {
  if (typeof window === "undefined") return null
  if (userUid) {
    const scoped = localStorage.getItem(`${NICKNAME_STORAGE_KEY}_${userUid}`)
    if (scoped) return scoped
  }
  return localStorage.getItem(NICKNAME_STORAGE_KEY)
}

export function setStoredNickname(nickname: string, userUid?: string) {
  if (typeof window === "undefined") return
  const cleaned = normalizeNickname(nickname)
  localStorage.setItem(NICKNAME_STORAGE_KEY, cleaned)
  if (userUid) localStorage.setItem(`${NICKNAME_STORAGE_KEY}_${userUid}`, cleaned)
}

export function normalizeNickname(raw: string): string {
  const stripped = raw.trim().replace(/^@+/, "").toLowerCase().replace(/[^a-z0-9._]/g, "_")
  return stripped ? `@${stripped}` : ""
}

export function toPublicHandle(displayName: string | undefined | null): string {
  if (!displayName) return "@partenaire"
  if (displayName.startsWith("@")) return normalizeNickname(displayName)
  const slug = displayName
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._]/g, "")
  return slug ? `@${slug}` : "@partenaire"
}

export function initialsFromHandle(handle: string): string {
  const clean = handle.replace(/^@/, "")
  if (!clean) return "?"
  const parts = clean.split(/[._-]/).filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return clean.slice(0, 2).toUpperCase()
}

/** Couleurs d’avatar stables (PDF transfert) */
const AVATAR_COLORS = ["#0E9F6E", C.accent, "#7C3AED", "#C77A08", "#E5484D", "#0E9F6E"] as const
export function avatarColor(seed: string): string {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h + seed.charCodeAt(i) * (i + 1)) % AVATAR_COLORS.length
  return AVATAR_COLORS[h]
}

/** Parse un montant API (30,029,510 | 30 029 510 | 30029510.00) → nombre. */
export function parseAmount(amount: string | number | undefined | null): number | null {
  if (amount === undefined || amount === null || amount === "") return null
  if (typeof amount === "number") return Number.isFinite(amount) ? amount : null
  const raw = String(amount).trim()
  // Format US milliers : 30,029,510 ou 30,029,510.00
  if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(raw)) {
    const n = parseFloat(raw.replace(/,/g, ""))
    return Number.isNaN(n) ? null : n
  }
  const n = parseFloat(raw.replace(/\s/g, "").replace(",", "."))
  return Number.isNaN(n) ? null : n
}

/** Affichage FCFA FR : 30 029 510 (espaces manuels — fiable sur WebView Android). */
export function formatFcfa(amount: string | number | undefined | null): string {
  const n = parseAmount(amount)
  if (n === null) return amount === undefined || amount === null || amount === "" ? "0" : String(amount)
  const rounded = Math.round(n)
  const neg = rounded < 0
  const digits = String(Math.abs(rounded)).replace(/\B(?=(\d{3})+(?!\d))/g, " ")
  return neg ? `-${digits}` : digits
}

export function statusPillClass(status: string): string {
  const s = (status || "").toLowerCase()
  if (["success", "completed", "réussi", "reussi", "sent_to_user", "terminée", "terminee"].includes(s))
    return "bp-pill-success"
  if (["sent", "envoyé", "envoye"].includes(s)) return "bp-pill-sent"
  if (
    ["pending", "cancellation_requested", "annulation demandée", "annulation demandee", "en attente"].includes(s)
  )
    return "bp-pill-pending"
  if (["failed", "cancelled", "annulée", "annulee", "échec", "echec"].includes(s)) return "bp-pill-failed"
  return "bp-pill-sent"
}

/** Surfaces — clair (PDF) / sombre selon le thème. */
export function pageBg(isDark: boolean) {
  return isDark ? C.darkBg : BP.bg
}
export function cardBg(isDark: boolean) {
  return isDark ? "#121C2E" : BP.card
}
export function textPrimary(isDark: boolean) {
  return isDark ? "#F3F6FB" : BP.text
}
export function borderTone(isDark: boolean) {
  return isDark ? "#243147" : BP.border
}
export function softSurface(isDark: boolean) {
  return isDark ? "#1A2436" : "#FFFFFF"
}
