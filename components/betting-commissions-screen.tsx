"use client"

import { useState, useEffect } from "react"
import { ChevronLeft, CheckCircle, Clock } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { authService } from "@/lib/auth"
import {
  bettingService,
  BettingTransaction,
  CommissionStats,
  PaymentHistoryResponse,
} from "@/lib/betting"
import { useTheme } from "@/lib/contexts"
import {
  BP,
  pageBg,
  cardBg,
  textPrimary,
  borderTone,
  softSurface,
  formatFcfa,
} from "@/lib/design"

interface BettingCommissionsScreenProps {
  onNavigateBack: () => void
}

/** PDF p.19 — Commissions : carte du mois + historique des paiements */
export function BettingCommissionsScreen({ onNavigateBack }: BettingCommissionsScreenProps) {
  const { toast } = useToast()
  const { theme } = useTheme()
  const isDark = theme === "dark"
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState<CommissionStats | null>(null)
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryResponse | null>(null)
  // Liste des commissions : par défaut celles du mois pas encore payées.
  const [filter, setFilter] = useState<"unpaid" | "all">("unpaid")
  const [unpaidMonth, setUnpaidMonth] = useState<BettingTransaction[] | null>(null)
  const [allItems, setAllItems] = useState<BettingTransaction[]>([])
  const [allPage, setAllPage] = useState(0)
  const [allHasMore, setAllHasMore] = useState(true)
  const [listLoading, setListLoading] = useState(false)
  const [unpaidShown, setUnpaidShown] = useState(50)

  const withCommission = (rows: BettingTransaction[]) =>
    rows.filter((t) => Number(t.commission_amount || 0) > 0)

  const loadAllPage = async (page: number) => {
    const accessToken = authService.getAccessToken()
    if (!accessToken) return
    setListLoading(true)
    try {
      const res = await bettingService.getTransactions(accessToken, "success", undefined, undefined, "-created_at", page)
      const rows = withCommission(res.results || [])
      setAllItems((prev) => (page === 1 ? rows : [...prev, ...rows]))
      setAllPage(page)
      setAllHasMore(Boolean(res.next))
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de charger les commissions",
        variant: "destructive",
      })
    } finally {
      setListLoading(false)
    }
  }

  useEffect(() => {
    if (filter === "all" && allPage === 0) loadAllPage(1)
  }, [filter])

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setIsLoading(true)
    try {
      const accessToken = authService.getAccessToken()
      if (!accessToken) throw new Error("No access token available")

      const now = new Date()
      const dateFrom = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
      const dateTo = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)

      const [statsData, historyData, unpaidData] = await Promise.all([
        bettingService.getCommissionStats(accessToken, dateFrom, dateTo),
        bettingService.getPaymentHistory(accessToken).catch(() => null),
        bettingService.getUnpaidCommissions(accessToken).catch(() => null),
      ])
      setStats(statsData)
      setPaymentHistory(historyData)
      setUnpaidMonth(withCommission(unpaidData?.current_month_transactions || []))
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible de charger les commissions",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const monthLabel = new Date()
    .toLocaleDateString("fr-FR", { month: "long" })
    .toUpperCase()

  const totalMonth = stats
    ? Number(stats.total_commission || 0) ||
      Number(stats.paid_commission || 0) + Number(stats.unpaid_commission || 0)
    : 0
  const paid = stats ? Number(stats.paid_commission || 0) : 0
  const unpaid = stats ? Number(stats.unpaid_commission || 0) : 0

  const formatPeriod = (payment: { period_start?: string; period_end?: string; created_at: string }) => {
    const fmt = (value?: string) => {
      if (!value) return ""
      const d = new Date(value)
      if (Number.isNaN(d.getTime())) return value
      return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "")
    }
    if (payment.period_start && payment.period_end) {
      return `Semaine du ${fmt(payment.period_start)}-${fmt(payment.period_end)}`
    }
    const d = new Date(payment.created_at)
    if (Number.isNaN(d.getTime())) return payment.created_at
    return d.toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" })
  }

  return (
    <div className="min-h-screen pb-10" style={{ background: pageBg(isDark) }}>
      {/* Header PDF : bouton blanc carré + titre (pas de refresh) */}
      <div className="px-4 pt-12 pb-5 flex items-center gap-3">
        <button
          type="button"
          onClick={onNavigateBack}
          className="w-10 h-10 rounded-[12px] flex items-center justify-center shrink-0 border"
          style={{ background: softSurface(isDark), borderColor: borderTone(isDark) }}
          aria-label="Retour"
        >
          <ChevronLeft className="w-5 h-5" style={{ color: textPrimary(isDark) }} />
        </button>
        <h1 className="text-[26px] font-extrabold tracking-tight" style={{ color: textPrimary(isDark) }}>
          Commissions
        </h1>
      </div>

      <div className="px-4">
        {/* Carte PDF : 2 sous-cartes translucides Déjà payée / À recevoir */}
        <div
          className="rounded-[24px] px-4 pt-5 pb-4 mb-7 text-white"
          style={{ background: "#0B8F63" }}
        >
          <p className="text-[11px] font-bold tracking-[0.08em] text-white/80 px-1">
            COMMISSION DU MOIS · {monthLabel}
          </p>
          <p className="text-[36px] font-extrabold tabular-nums mt-3 leading-none tracking-tight px-1">
            {isLoading ? "…" : formatFcfa(totalMonth)}{" "}
            <span className="text-[15px] font-bold tracking-normal">FCFA</span>
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <div
              className="rounded-[16px] px-3.5 py-3"
              style={{ background: "rgba(255,255,255,0.16)" }}
            >
              <p className="text-[12px] text-white/80">Déjà payée</p>
              <p className="text-[18px] font-extrabold tabular-nums mt-1.5">
                {isLoading ? "…" : `${formatFcfa(paid)} F`}
              </p>
            </div>
            <div
              className="rounded-[16px] px-3.5 py-3"
              style={{ background: "rgba(255,255,255,0.16)" }}
            >
              <p className="text-[12px] text-white/80">À recevoir</p>
              <p className="text-[18px] font-extrabold tabular-nums mt-1.5">
                {isLoading ? "…" : `${formatFcfa(unpaid)} F`}
              </p>
            </div>
          </div>
        </div>

        <p
          className="text-[11px] font-bold tracking-[0.14em] mb-3 px-0.5"
          style={{ color: BP.muted }}
        >
          MES COMMISSIONS
        </p>
        <div className="flex gap-2 mb-3">
          {([
            ["unpaid", "Non payées · ce mois"],
            ["all", "Toutes"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className="px-3.5 py-2 rounded-full text-[13px] font-bold border"
              style={
                filter === key
                  ? { background: BP.green, color: "#fff", borderColor: BP.green }
                  : { background: cardBg(isDark), color: textPrimary(isDark), borderColor: borderTone(isDark) }
              }
            >
              {label}
            </button>
          ))}
        </div>

        {(() => {
          const rows = filter === "unpaid" ? (unpaidMonth || []).slice(0, unpaidShown) : allItems
          const loading = filter === "unpaid" ? isLoading && unpaidMonth === null : listLoading && allItems.length === 0
          if (loading) {
            return (
              <div className="py-8 text-center text-sm" style={{ color: BP.muted }}>
                Chargement…
              </div>
            )
          }
          if (rows.length === 0) {
            return (
              <div
                className="rounded-[18px] border p-6 text-center mb-7"
                style={{ background: cardBg(isDark), borderColor: borderTone(isDark) }}
              >
                <p className="text-sm font-semibold" style={{ color: BP.muted }}>
                  {filter === "unpaid" ? "Aucune commission à recevoir ce mois-ci" : "Aucune commission pour le moment"}
                </p>
              </div>
            )
          }
          return (
            <div className="space-y-2.5 mb-7">
              {rows.map((t) => {
                const d = new Date(t.created_at)
                const when = Number.isNaN(d.getTime())
                  ? t.created_at
                  : d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" }).replace(".", "") +
                    " · " + d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
                return (
                  <div
                    key={t.uid}
                    className="flex items-center gap-3 p-3.5 rounded-[16px] border"
                    style={{ background: cardBg(isDark), borderColor: borderTone(isDark) }}
                  >
                    <div
                      className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: t.commission_paid ? "rgba(14,159,110,0.12)" : "rgba(245,158,11,0.14)" }}
                    >
                      {t.commission_paid
                        ? <CheckCircle className="w-5 h-5" style={{ color: BP.green }} />
                        : <Clock className="w-5 h-5" style={{ color: "#D97706" }} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[14px] font-bold truncate" style={{ color: textPrimary(isDark) }}>
                        {t.transaction_type === "withdrawal" ? "Retrait" : "Dépôt"} · {t.platform_name}
                      </p>
                      <p className="text-[12px] mt-0.5 truncate" style={{ color: BP.muted }}>
                        {when} · {formatFcfa(t.amount)} F · {t.commission_paid ? "Payée" : "À recevoir"}
                      </p>
                    </div>
                    <p className="text-[15px] font-extrabold tabular-nums shrink-0" style={{ color: t.commission_paid ? BP.green : "#D97706" }}>
                      +{formatFcfa(t.commission_amount)}
                    </p>
                  </div>
                )
              })}
              {filter === "unpaid" && (unpaidMonth?.length || 0) > unpaidShown && (
                <button
                  type="button"
                  onClick={() => setUnpaidShown((n) => n + 50)}
                  className="w-full py-3 rounded-[14px] text-[14px] font-bold border"
                  style={{ background: cardBg(isDark), color: BP.green, borderColor: borderTone(isDark) }}
                >
                  Voir plus ({(unpaidMonth?.length || 0) - unpaidShown} restantes)
                </button>
              )}
              {filter === "all" && allHasMore && (
                <button
                  type="button"
                  disabled={listLoading}
                  onClick={() => loadAllPage(allPage + 1)}
                  className="w-full py-3 rounded-[14px] text-[14px] font-bold border"
                  style={{ background: cardBg(isDark), color: BP.green, borderColor: borderTone(isDark) }}
                >
                  {listLoading ? "Chargement…" : "Voir plus"}
                </button>
              )}
            </div>
          )
        })()}

        <p
          className="text-[11px] font-bold tracking-[0.14em] mb-3 px-0.5"
          style={{ color: BP.muted }}
        >
          HISTORIQUE DES PAIEMENTS
        </p>

        {isLoading && !paymentHistory ? (
          <div className="py-12 text-center text-sm" style={{ color: BP.muted }}>
            Chargement…
          </div>
        ) : paymentHistory && paymentHistory.payments.length > 0 ? (
          <div className="space-y-3">
            {paymentHistory.payments.map((payment) => (
              <div
                key={payment.uid}
                className="flex items-center gap-3 p-4 rounded-[18px] border"
                style={{
                  background: cardBg(isDark),
                  borderColor: borderTone(isDark),
                  boxShadow: isDark ? "none" : "0 4px 16px rgba(14,26,46,0.04)",
                }}
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
                  style={{ background: "rgba(14,159,110,0.12)" }}
                >
                  <CheckCircle className="w-5 h-5" style={{ color: BP.green }} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] font-extrabold" style={{ color: textPrimary(isDark) }}>
                    Commission payée
                  </p>
                  <p className="text-[12px] mt-0.5 truncate" style={{ color: BP.muted }}>
                    {formatPeriod(payment)}
                  </p>
                </div>
                <p className="text-[16px] font-extrabold tabular-nums shrink-0" style={{ color: BP.green }}>
                  +{formatFcfa(payment.total_amount)}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div
            className="rounded-[18px] border p-8 text-center"
            style={{ background: cardBg(isDark), borderColor: borderTone(isDark) }}
          >
            <p className="text-sm font-semibold" style={{ color: BP.muted }}>
              Aucun paiement enregistré pour le moment
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
