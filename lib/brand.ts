/** Brand / flavor config (blaffa | turaincash | yapson) */

export type BrandId = "blaffa" | "turaincash" | "yapson"

export type BrandConfig = {
  id: BrandId
  name: string
  shortName: string
  tagline: string
  logoSrc: string
  apiBaseUrl: string
  /** Accent for logo tile when no image */
  logoBg: string
  primaryLetter: string
  /** Couleurs de la release (build) : boutons, accent, fond. */
  colors: BrandColors
  /**
   * Parcours paris côté Connect :
   * - "mobcash" : betting/user/transactions/mobcash/* (mobcash_api, ex. api.blaffa-change.net)
   * - "partner" : verify_user_id / create_deposit / create_withdrawal (API partenaire mobcash_inte,
   *   config Connect « BLAFFA », ex. api.turaincash.com)
   */
  bettingRoute: "mobcash" | "partner"
  /** mobcash_inte de la marque (liste des plateformes / villes pour le PDF) */
  appNamesUrl: string
}

export type BrandColors = {
  /** Boutons principaux (Blaffa : vert) */
  primary: string
  primaryHover: string
  primaryRgb: string
  /** Accent : icônes, liens, pastilles « envoyé » (Blaffa : bleu) */
  accent: string
  accentRgb: string
  /** Fond foncé : en-tête, menu */
  navy: string
  navyHover: string
  /** Fond de page (clair) */
  bg: string
  /** Fond de page / menu (sombre) */
  darkBg: string
}

/** Palette Blaffa actuelle — ne pas modifier (référence). */
const BLAFFA_COLORS: BrandColors = {
  primary: "#0E9F6E",
  primaryHover: "#0C8A5F",
  primaryRgb: "14, 159, 110",
  accent: "#2F6BFF",
  accentRgb: "47, 107, 255",
  navy: "#0E1A2E",
  navyHover: "#152238",
  bg: "#EEF2F8",
  darkBg: "#0A1220",
}

/** TurainCash : noir / or du logo. Or foncé pour garder le texte blanc lisible. */
const TURAINCASH_COLORS: BrandColors = {
  primary: "#B3862A",
  primaryHover: "#9C7423",
  primaryRgb: "179, 134, 42",
  accent: "#B3862A",
  accentRgb: "179, 134, 42",
  navy: "#0B0B0D",
  navyHover: "#1C1C20",
  bg: "#F6F3EC",
  darkBg: "#0B0B0D",
}

const BRANDS: Record<BrandId, BrandConfig> = {
  blaffa: {
    id: "blaffa",
    name: "Blaffa Pay",
    shortName: "Blaffa",
    tagline: "Connecte-toi à ton espace partenaire",
    logoSrc: "/brands/blaffa/logo.png",
    apiBaseUrl: "https://connect.api.blaffa.net",
    logoBg: "#2F6BFF",
    primaryLetter: "B",
    colors: BLAFFA_COLORS,
    bettingRoute: "mobcash",
    appNamesUrl: "https://api.blaffa.net/blaffa/app_name",
  },
  turaincash: {
    id: "turaincash",
    name: "TurainCash",
    shortName: "TurainCash",
    tagline: "Espace partenaire TurainCash",
    logoSrc: "/brands/turaincash/logo.png",
    apiBaseUrl: "https://connect.turaincash.net",
    logoBg: "#0B0B0D",
    primaryLetter: "T",
    colors: TURAINCASH_COLORS,
    bettingRoute: "partner",
    appNamesUrl: "https://api.turaincash.com/blaffa/app_name",
  },
  yapson: {
    id: "yapson",
    name: "Yapson",
    shortName: "Yapson",
    tagline: "Espace partenaire Yapson",
    logoSrc: "/brands/yapson/logo.png",
    apiBaseUrl: "https://connect.yapson.net",
    logoBg: "#EA580C",
    primaryLetter: "Y",
    colors: BLAFFA_COLORS,
    bettingRoute: "mobcash",
    appNamesUrl: "https://api.blaffa.net/blaffa/app_name",
  },
}

function resolveBrandId(): BrandId {
  const raw = (process.env.NEXT_PUBLIC_BRAND || "blaffa").toLowerCase().trim()
  if (raw === "turaincash" || raw === "turain") return "turaincash"
  if (raw === "yapson") return "yapson"
  return "blaffa"
}

export const BRAND_ID = resolveBrandId()
export const BRAND: BrandConfig = BRANDS[BRAND_ID]

/** API base — env override wins, else brand default */
export function getApiBaseUrl(): string {
  const fromEnv = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim().replace(/\/$/, "")
  if (fromEnv) return fromEnv
  return BRAND.apiBaseUrl.replace(/\/$/, "")
}
