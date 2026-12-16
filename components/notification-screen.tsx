"use client"

import { useState, useEffect, useCallback } from "react"
import {
  ArrowLeft,
  Bell,
  RefreshCw,
  Send,
  ArrowUpRight,
  ArrowDownRight,
  X,
  Zap,
  Target,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { useTheme } from "@/lib/contexts"
import { authService } from "@/lib/auth"
import { partnerV2Service, type PartnerV2ActivityItem } from "@/lib/partner-v2"
import {
  BP,
  pageBg,
  cardBg,
  textPrimary,
  borderTone,
  softSurface,
  formatFcfa,
} from "@/lib/design"

interface NotificationScreenProps {
  onNavigateBack: () => void
}

type NotifType = "transfer" | "deposit" | "withdraw" | "system" | "cancel" | "recharge" | "betting"

interface Notification {
  id: string
  type: NotifType
  title: string
  message: string
  timestamp: string
  isRead: boolean
}

function mapActivity(item: PartnerV2ActivityItem): Notification {
  const amount = formatFcfa(item.amount)
  const status = (item.status_display || item.status || "").toLowerCase()
  const isCancel =
    status.includes("annul") ||
    status.includes("cancel") ||
    status.includes("échec") ||
    status.includes("echec") ||
    status.includes("fail")

  let type: NotifType = "system"
  if (item.source === "transfer") type = "transfer"
  else if (item.source === "recharge") type = "recharge"
  else if (item.source === "betting") type = "betting"
  else if (item.source === "transaction") {
    if (isCancel) type = "cancel"
    else if (item.type === "deposit" || item.direction === "in") type = "deposit"
    else type = "withdraw"
  } else if (isCancel) type = "cancel"

  const title = item.label || "Notification"
  const who = item.title || item.display_recipient_name || item.recipient_phone || ""
  const statusLabel = item.status_display || item.status || ""
  const message = [who, `${amount} FCFA`, statusLabel].filter(Boolean).join(" · ")

  return {
    id: `${item.source}-${item.uid}`,
    type,
    title,
    message,
    timestamp: item.created_at,
    isRead: true,
  }
}

/** PDF p.18 — Notifications (alimenté par l’activité partenaire) */
export function NotificationScreen({ onNavigateBack }: NotificationScreenProps) {
  const { toast } = useToast()
  const { theme } = useTheme()
  const isDark = theme === "dark"
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [filter, setFilter] = useState<"all" | "transfer" | "system">("all")

  const loadNotifications = useCallback(async () => {
    setIsLoading(true)
    try {
      const token = authService.getAccessToken()
      if (!token) {
        setNotifications([])
        return
      }
      const activity = await partnerV2Service.getActivity(token, 50)
      setNotifications(activity.map(mapActivity))
    } catch {
      toast({
        title: "Erreur",
        description: "Impossible de charger les notifications",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }, [toast])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const formatTimestamp = (timestamp: string) => {
    const diff = Math.floor((Date.now() - new Date(timestamp).getTime()) / 60000)
    if (Number.isNaN(diff)) return ""
    if (diff < 1) return "maintenant"
    if (diff < 60) return `${diff} min`
    if (diff < 1440) return `${Math.floor(diff / 60)} h`
    return `${Math.floor(diff / 1440)} j`
  }

  const iconFor = (type: NotifType) => {
    switch (type) {
      case "transfer":
        return { bg: "rgba(124,58,237,0.12)", color: BP.violet, Icon: Send }
      case "deposit":
        return { bg: "rgba(14,159,110,0.12)", color: BP.green, Icon: ArrowUpRight }
      case "withdraw":
        return { bg: "rgba(var(--bp-blue-rgb), 0.12)", color: BP.blue, Icon: ArrowDownRight }
      case "recharge":
        return { bg: "rgba(199,122,8,0.12)", color: BP.amber, Icon: Zap }
      case "betting":
        return { bg: "rgba(229,72,77,0.12)", color: BP.red, Icon: Target }
      case "cancel":
        return { bg: "rgba(229,72,77,0.12)", color: BP.red, Icon: X }
      default:
        return { bg: "rgba(14,26,46,0.08)", color: BP.muted, Icon: Bell }
    }
  }

  const filtered = notifications.filter((n) => {
    if (filter === "transfer")
      return n.type === "transfer" || n.type === "deposit" || n.type === "withdraw" || n.type === "recharge" || n.type === "betting"
    if (filter === "system") return n.type === "system" || n.type === "cancel"
    return true
  })

  const tabs = [
    { key: "all" as const, label: "Toutes" },
    { key: "transfer" as const, label: "Transferts" },
    { key: "system" as const, label: "Système" },
  ]

  return (
    <div className="min-h-screen" style={{ background: pageBg(isDark) }}>
      <div className="px-4 pt-12 pb-4 flex items-center gap-3">
        <button
          onClick={onNavigateBack}
          className="w-10 h-10 rounded-[12px] flex items-center justify-center border"
          style={{ background: softSurface(isDark), borderColor: borderTone(isDark) }}
        >
          <ArrowLeft className="w-5 h-5" style={{ color: textPrimary(isDark) }} />
        </button>
        <h1 className="text-[17px] font-extrabold flex-1" style={{ color: textPrimary(isDark) }}>
          Notifications
        </h1>
        <button onClick={() => void loadNotifications()} className="p-2" style={{ color: BP.muted }}>
          <RefreshCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />
        </button>
      </div>

      <div className="px-4 mb-4">
        <div
          className="flex gap-1 p-1 rounded-full border"
          style={{ background: softSurface(isDark), borderColor: borderTone(isDark) }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className="flex-1 h-9 rounded-full text-[13px] font-bold transition"
              style={
                filter === tab.key
                  ? { background: BP.navy, color: "#fff" }
                  : { background: "transparent", color: BP.muted }
              }
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="px-4 pb-10 space-y-2.5">
        {isLoading ? (
          <div className="flex justify-center py-16">
            <RefreshCw className="w-6 h-6 animate-spin" style={{ color: BP.primary }} />
          </div>
        ) : filtered.length > 0 ? (
          filtered.map((n) => {
            const { bg, color, Icon } = iconFor(n.type)
            return (
              <div
                key={n.id}
                className="p-3.5 rounded-[18px] border flex items-start gap-3"
                style={{
                  background: cardBg(isDark),
                  borderColor: borderTone(isDark),
                  boxShadow: isDark ? "none" : "0 4px 16px rgba(14,26,46,0.04)",
                  opacity: n.isRead ? 0.85 : 1,
                }}
              >
                <div
                  className="w-11 h-11 rounded-[14px] flex items-center justify-center shrink-0"
                  style={{ background: bg, color }}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-extrabold text-[14px]" style={{ color: textPrimary(isDark) }}>
                      {n.title}
                    </p>
                    <span className="text-[11px] shrink-0" style={{ color: BP.muted }}>
                      {formatTimestamp(n.timestamp)}
                    </span>
                  </div>
                  <p className="text-[13px] mt-0.5 leading-snug" style={{ color: BP.muted }}>
                    {n.message}
                  </p>
                </div>
              </div>
            )
          })
        ) : (
          <div
            className="py-14 text-center rounded-[18px] border"
            style={{ background: cardBg(isDark), borderColor: borderTone(isDark) }}
          >
            <Bell className="w-8 h-8 mx-auto mb-3" style={{ color: BP.muted }} />
            <p className="font-bold" style={{ color: textPrimary(isDark) }}>
              Aucune notification
            </p>
            <p className="text-sm mt-1" style={{ color: BP.muted }}>
              Les alertes transferts et système apparaîtront ici
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
