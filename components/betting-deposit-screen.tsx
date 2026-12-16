"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Search, Loader2, X, Check, Briefcase } from "lucide-react"
import { authService } from "@/lib/auth"
import { bettingService, BettingPlatform } from "@/lib/betting"
import { formatNumberWithSpaces } from "@/lib/utils"
import { useTheme } from "@/lib/contexts"
import {
  BP,
  pageBg,
  cardBg,
  textPrimary,
  borderTone,
  softSurface,
} from "@/lib/design"

interface BettingDepositScreenProps {
  onNavigateBack: () => void
  platformUid?: string
  onTransactionSuccess?: () => void
}

/** PDF p.10–12 — MobCash dépôt */
export function BettingDepositScreen({
  onNavigateBack,
  platformUid,
  onTransactionSuccess,
}: BettingDepositScreenProps) {
  const { theme } = useTheme()
  const isDark = theme === "dark"
  const softInput = {
    background: softSurface(isDark),
    borderColor: borderTone(isDark),
    color: textPrimary(isDark),
    boxShadow: isDark ? "none" : "0 1px 2px rgba(14,26,46,0.04)",
  }

  const [platform, setPlatform] = useState<BettingPlatform | null>(null)
  const [isLoadingPlatform, setIsLoadingPlatform] = useState(true)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [bettingUserId, setBettingUserId] = useState("")
  const [amount, setAmount] = useState("")
  const [isVerifying, setIsVerifying] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [verifiedUser, setVerifiedUser] = useState<{ UserId: number; Name?: string } | null>(null)
  const [lastAmount, setLastAmount] = useState("")
  const [error, setError] = useState("")

  useEffect(() => {
    if (platformUid) loadPlatformDetails()
  }, [platformUid])

  const loadPlatformDetails = async () => {
    setIsLoadingPlatform(true)
    try {
      const accessToken = authService.getAccessToken()
      if (!accessToken || !platformUid) throw new Error("Missing credentials or platform ID")
      const platformData = await bettingService.getPlatformDetails(accessToken, platformUid)
      try {
        const externalData = await bettingService.getExternalPlatformData()
        const match = externalData.find(
          (ext) =>
            ext.id === platformData.external_id ||
            ext.name.toLowerCase() === platformData.name.toLowerCase() ||
            ext.public_name?.toLowerCase() === platformData.name.toLowerCase()
        )
        if (match) {
          setPlatform({
            ...platformData,
            city: match.city || platformData.city,
            street: match.street || platformData.street,
            external_image: match.image || platformData.external_image,
            logo: platformData.logo || match.image,
          })
        } else setPlatform(platformData)
      } catch {
        setPlatform(platformData)
      }
    } catch {
      onNavigateBack()
    } finally {
      setIsLoadingPlatform(false)
    }
  }

  const handleVerifyUserId = async () => {
    if (!bettingUserId || !platform) return
    setIsVerifying(true)
    setError("")
    try {
      const accessToken = authService.getAccessToken()
      if (!accessToken) throw new Error("No access token available")
      const result = await bettingService.verifyUserId(accessToken, {
        platform_uid: platform.uid,
        betting_user_id: bettingUserId,
      })
      if (result.success && result.user && result.user.user_id !== 0) {
        setVerifiedUser({ UserId: result.user.user_id, Name: result.user.name })
        setStep(2)
      } else setError("ID de pari invalide")
    } catch (err: any) {
      setError(err.message || "Impossible de vérifier l'ID")
    } finally {
      setIsVerifying(false)
    }
  }

  const handleCreateDeposit = async () => {
    if (!verifiedUser || !amount || parseFloat(amount) <= 0 || !platform) return
    setIsCreating(true)
    setError("")
    try {
      const accessToken = authService.getAccessToken()
      if (!accessToken) throw new Error("No access token available")
      const result = await bettingService.createDeposit(accessToken, {
        platform_uid: platform.uid,
        betting_user_id: bettingUserId,
        amount,
      })
      if (result.success) {
        if (result.transaction && result.transaction.status === "failed") {
          setError(result.transaction.external_response?.error || result.transaction.notes || "Le dépôt a échoué")
        } else {
          setLastAmount(amount)
          setStep(3)
          if (onTransactionSuccess) onTransactionSuccess()
        }
      } else throw new Error(result.message || "Le dépôt a échoué")
    } catch (err: any) {
      setError(err.message || "Impossible de créer le dépôt")
    } finally {
      setIsCreating(false)
    }
  }

  const clientName = verifiedUser?.Name?.trim() || "Client"
  const prettyCity = platform?.city
    ? platform.city
        .toLowerCase()
        .split(/\s+/)
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ""))
        .join(" ")
    : ""
  const platformLine = [platform?.name, prettyCity].filter(Boolean).join(" · ")

  if (isLoadingPlatform) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: pageBg(isDark) }}>
        <Loader2 className="w-8 h-8 animate-spin" style={{ color: BP.blue }} />
      </div>
    )
  }

  if (step === 3) {
    return (
      <div className="min-h-screen flex flex-col px-4" style={{ background: pageBg(isDark) }}>
        <div className="flex-1 flex flex-col items-center justify-center text-center pt-8">
          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mb-6"
            style={{ background: "rgba(14,159,110,0.16)" }}
          >
            <Check className="w-10 h-10" strokeWidth={3} style={{ color: BP.green }} />
          </div>
          <h1 className="text-[22px] font-extrabold mb-2" style={{ color: textPrimary(isDark) }}>
            Dépôt effectué
          </h1>
          <p className="text-[28px] font-extrabold tabular-nums mb-2" style={{ color: BP.green }}>
            +{formatNumberWithSpaces(lastAmount)} FCFA
          </p>
          <p className="text-[14px]" style={{ color: BP.muted }}>
            Crédité à <span className="font-bold" style={{ color: textPrimary(isDark) }}>{clientName}</span>
          </p>
          <p className="text-[12px] mt-1" style={{ color: BP.muted }}>
            {platform?.name} · ID {bettingUserId}
          </p>
        </div>
        <div className="pb-10 max-w-sm mx-auto w-full">
          <button
            type="button"
            onClick={onNavigateBack}
            className="w-full h-[52px] rounded-[16px] font-bold text-white"
            style={{ background: BP.primary }}
          >
            Retour à l&apos;accueil
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ background: pageBg(isDark) }}>
      <div className="px-4 pt-12 pb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={step === 2 ? () => setStep(1) : onNavigateBack}
          className="w-10 h-10 rounded-[12px] flex items-center justify-center border shrink-0 active:scale-95"
          style={{ background: softSurface(isDark), borderColor: borderTone(isDark) }}
        >
          <ArrowLeft className="w-5 h-5" style={{ color: textPrimary(isDark) }} />
        </button>
        <div className="min-w-0">
          <h1 className="text-[17px] font-extrabold" style={{ color: textPrimary(isDark) }}>
            Dépôt de Paris
          </h1>
          <p className="text-[12px] truncate" style={{ color: BP.muted }}>
            {step === 1 ? platformLine || platform?.name : "Compte trouvé"}
          </p>
        </div>
      </div>

      <div className="px-4 flex-1 pb-8">
        {step === 1 && (
          <div className="space-y-4 pt-6">
            <h2 className="text-[22px] font-extrabold text-center" style={{ color: textPrimary(isDark) }}>
              Déposer
            </h2>
            <div className="space-y-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: BP.muted }}>
                ID utilisateur de Paris
              </p>
              <div className="relative">
                <input
                  type="tel"
                  inputMode="numeric"
                  value={bettingUserId}
                  onChange={(e) => setBettingUserId(e.target.value)}
                  placeholder="Entre l'ID utilisateur…"
                  className="w-full h-14 px-4 rounded-[14px] text-base font-semibold border outline-none focus:ring-2 focus:ring-[rgba(var(--bp-blue-rgb),0.25)]"
                  style={softInput}
                />
                {bettingUserId && (
                  <button
                    type="button"
                    onClick={() => setBettingUserId("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1"
                    style={{ color: BP.muted }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={handleVerifyUserId}
              disabled={!bettingUserId || isVerifying}
              className="w-full h-[52px] rounded-[16px] font-bold text-white flex items-center justify-center gap-2 disabled:opacity-45"
              style={{ background: BP.blue }}
            >
              {isVerifying ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
              Rechercher le compte
            </button>
            {error && (
              <div className="p-3 rounded-[14px] text-sm font-semibold" style={{ color: BP.red, background: "rgba(229,72,77,0.1)" }}>
                {error}
              </div>
            )}
          </div>
        )}

        {step === 2 && verifiedUser && (
          <div className="space-y-8 pt-2">
            <div
              className="p-4 rounded-[18px] border flex items-start gap-3"
              style={{
                background: cardBg(isDark),
                borderColor: borderTone(isDark),
                boxShadow: isDark ? "none" : "0 8px 24px rgba(14,26,46,0.06)",
              }}
            >
              <div className="w-12 h-12 rounded-full flex items-center justify-center shrink-0" style={{ background: BP.primary }}>
                <Check className="w-6 h-6 text-white" strokeWidth={3} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="text-[12px] font-mono font-bold" style={{ color: textPrimary(isDark) }}>
                    ID {bettingUserId}
                  </span>
                  <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full text-white" style={{ background: BP.primary }}>
                    Vérifié
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-md"
                    style={{ background: "rgba(var(--bp-blue-rgb), 0.12)", color: BP.blue }}
                  >
                    {platform?.name}
                  </span>
                </div>
                <p className="text-[18px] font-extrabold leading-snug break-words" style={{ color: textPrimary(isDark) }}>
                  {clientName}
                </p>
                {(platform?.city || platform?.street) && (
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {platform?.city && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase"
                        style={{ background: pageBg(isDark), color: BP.muted }}
                      >
                        {platform.city}
                      </span>
                    )}
                    {platform?.street && (
                      <span
                        className="text-[10px] font-bold px-2 py-0.5 rounded-md uppercase"
                        style={{ background: pageBg(isDark), color: BP.muted }}
                      >
                        {platform.street}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="text-center">
              <p className="text-[14px] font-bold mb-1" style={{ color: BP.muted }}>
                FCFA
              </p>
              <input
                type="tel"
                inputMode="decimal"
                value={amount ? formatNumberWithSpaces(amount) : ""}
                onChange={(e) => setAmount(e.target.value.replace(/[^\d]/g, ""))}
                placeholder="0"
                className="w-full border-0 outline-none ring-0 shadow-none text-center text-[42px] font-extrabold tabular-nums bg-transparent p-0"
                style={{ color: textPrimary(isDark), caretColor: BP.primary }}
                autoFocus
              />
            </div>

            <button
              type="button"
              onClick={handleCreateDeposit}
              disabled={!amount || parseFloat(amount) <= 0 || isCreating}
              className="w-full h-[52px] rounded-[16px] font-bold text-white flex items-center justify-center gap-2 disabled:opacity-45"
              style={{ background: BP.primary }}
            >
              {isCreating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Briefcase className="w-5 h-5" />}
              Déposer
            </button>
            {error && (
              <div className="p-3 rounded-[14px] text-sm font-semibold" style={{ color: BP.red, background: "rgba(229,72,77,0.1)" }}>
                {error}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
