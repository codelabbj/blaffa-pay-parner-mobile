/**
 * Push FCM (Capacitor) → enregistrement Connect /api/payments/user/fcm-tokens/
 */

import { Capacitor } from "@capacitor/core"
import { PushNotifications } from "@capacitor/push-notifications"
import { authService } from "@/lib/auth"
import { BRAND, getApiBaseUrl } from "@/lib/brand"

const CHANNEL_ID = "blaffa_partner_alerts"
let pushStarted = false

export type PushNavigateTarget =
  | "notifications"
  | "transaction-history"
  | "transfer-history"
  | "recharge-history"
  | "dashboard"

function mapDataToScreen(data: Record<string, unknown>): PushNavigateTarget {
  const type = String(data?.type || "").toLowerCase()
  if (type.includes("transfer")) return "transfer-history"
  if (type.includes("recharge")) return "recharge-history"
  if (type.includes("transaction") || type.includes("deposit") || type.includes("withdraw") || type.includes("cancel"))
    return "transaction-history"
  if (type.includes("notification")) return "notifications"
  return "notifications"
}

async function registerTokenOnConnect(token: string) {
  const access = authService.getAccessToken()
  if (!access || !token || token.length < 20) return

  const base = getApiBaseUrl()
  const label = `App Android ${navigator.userAgent.match(/Android [\d.]+/)?.[0] || ""}`.trim()

  await fetch(`${base}/api/payments/user/fcm-tokens/`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${access}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      token,
      platform: "android",
      device_label: label || `${BRAND.name} Partner`,
    }),
  })
}

/** Démarre les push après login (no-op hors app native). */
export async function setupPartnerPush(opts: {
  navigate: (screen: PushNavigateTarget) => void
}): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  if (pushStarted) return
  pushStarted = true

  try {
    let perm = await PushNotifications.checkPermissions()
    if (perm.receive === "prompt" || perm.receive === "prompt-with-rationale") {
      perm = await PushNotifications.requestPermissions()
    }
    if (perm.receive !== "granted") {
      pushStarted = false
      return
    }

    await PushNotifications.createChannel({
      id: CHANNEL_ID,
      name: `Alertes ${BRAND.name} Partner`,
      description: "Transferts, dépôts, recharges et annulations",
      importance: 5,
      visibility: 1,
      lights: true,
      lightColor: "#0E9F6E",
      vibration: true,
    }).catch(() => undefined)

    await PushNotifications.addListener("registration", (t) => {
      void registerTokenOnConnect(t.value).catch(() => undefined)
    })

    await PushNotifications.addListener("registrationError", () => {
      pushStarted = false
    })

    await PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
      const data = (action?.notification?.data || {}) as Record<string, unknown>
      opts.navigate(mapDataToScreen(data))
    })

    await PushNotifications.register()
  } catch {
    pushStarted = false
  }
}

/** Réessaie l’enregistrement token si la session vient d’être restaurée. */
export function resetPartnerPushGuard() {
  pushStarted = false
}
