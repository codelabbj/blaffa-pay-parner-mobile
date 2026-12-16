"use client"

import { useEffect, useState } from "react"
import { Input } from "@/components/ui/input"
import { Loader2, ShieldCheck, Copy, ExternalLink, LogOut } from "lucide-react"
import { useTheme } from "@/lib/contexts"
import { authService } from "@/lib/auth"
import { BRAND } from "@/lib/brand"
import { qrDataUrl } from "@/lib/qr-code"
import { BP, pageBg, textPrimary, softSurface } from "@/lib/design"

interface TwoFactorScreenProps {
  onDone: () => void
  onLogout: () => void
}

type Step = "loading" | "setup" | "backup" | "error"

/**
 * Activation obligatoire de la double authentification (Google Authenticator)
 * pour l'app partenaire : clé (ouvrir l'appli / copier / QR), code, codes de secours.
 */
export function TwoFactorScreen({ onDone, onLogout }: TwoFactorScreenProps) {
  const { theme } = useTheme()
  const isDark = theme === "dark"
  const [step, setStep] = useState<Step>("loading")
  const [secret, setSecret] = useState("")
  const [otpauth, setOtpauth] = useState("")
  const [code, setCode] = useState("")
  const [backupCodes, setBackupCodes] = useState<string[]>([])
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)

  const load = async () => {
    setStep("loading")
    setError("")
    try {
      const res = await authService.twoFactorSetup()
      setSecret(res.secret)
      setOtpauth(res.otpauth_uri)
      setStep("setup")
    } catch (e: any) {
      if (e?.code === "totp_already_enabled") {
        onDone()
        return
      }
      setError(e?.message || "Impossible de préparer la double authentification.")
      setStep("error")
    }
  }

  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const copySecret = async () => {
    try {
      await navigator.clipboard.writeText(secret)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* presse-papiers indisponible : la clé reste affichée */
    }
  }

  const verify = async () => {
    if (code.trim().length < 6) {
      setError("Saisis le code à 6 chiffres affiché dans Google Authenticator.")
      return
    }
    setBusy(true)
    setError("")
    try {
      const res = await authService.twoFactorVerify(code)
      setBackupCodes(res.backup_codes)
      setStep("backup")
    } catch (e: any) {
      setError(e?.code === "totp_invalid" ? "Code incorrect. Vérifie l'heure du téléphone et réessaie." : e?.message || "Erreur, réessaie.")
      setCode("")
    } finally {
      setBusy(false)
    }
  }

  const primaryButton =
    "w-full h-[52px] rounded-[16px] font-bold text-white flex items-center justify-center gap-2 disabled:opacity-60"

  return (
    <div className="min-h-screen flex flex-col px-4" style={{ background: pageBg(isDark) }}>
      <div className="flex-1 flex flex-col max-w-md mx-auto w-full pt-14 pb-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div
            className="w-[56px] h-[56px] rounded-[16px] flex items-center justify-center mb-4 shadow-md"
            style={{ background: BP.primary }}
          >
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-[22px] font-extrabold tracking-tight" style={{ color: textPrimary(isDark) }}>
            Sécurise ton compte
          </h1>
          <p className="mt-2 text-[14px]" style={{ color: BP.muted }}>
            {step === "backup"
              ? "Dernière étape : garde ces codes de secours."
              : `Active la double authentification pour utiliser ${BRAND.name}.`}
          </p>
        </div>

        {step === "loading" && (
          <div className="flex-1 flex items-center justify-center">
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: BP.primary }} />
          </div>
        )}

        {step === "error" && (
          <div className="flex-1 space-y-4">
            <p className="text-sm font-medium text-center" style={{ color: BP.red }}>
              {error}
            </p>
            <button type="button" onClick={load} className={primaryButton} style={{ background: BP.primary }}>
              Réessayer
            </button>
          </div>
        )}

        {step === "setup" && (
          <div className="flex-1 space-y-4">
            <ol className="space-y-1 text-[13px] leading-relaxed" style={{ color: textPrimary(isDark) }}>
              <li>1. Installe <b>Google Authenticator</b> depuis le Play Store.</li>
              <li>2. Ajoute ton compte avec le bouton ci-dessous (ou la clé).</li>
              <li>3. Saisis le code à 6 chiffres qu&apos;il affiche.</li>
            </ol>

            <a
              href={otpauth}
              className="w-full h-[48px] rounded-[14px] font-semibold flex items-center justify-center gap-2 border-2"
              style={{ borderColor: BP.primary, color: BP.primary }}
            >
              <ExternalLink className="w-4 h-4" />
              Ouvrir Google Authenticator
            </a>

            <div className="rounded-[14px] px-4 py-3" style={{ background: softSurface(isDark) }}>
              <span className="text-[12px] font-medium block mb-1" style={{ color: BP.muted }}>
                Clé (si le bouton ne marche pas : « Saisir une clé »)
              </span>
              <div className="flex items-center gap-2">
                <code className="flex-1 break-all text-[14px] font-bold tracking-wider" style={{ color: textPrimary(isDark) }}>
                  {secret}
                </code>
                <button type="button" onClick={copySecret} className="p-2" aria-label="Copier la clé" style={{ color: BP.primary }}>
                  <Copy className="w-5 h-5" />
                </button>
              </div>
              {copied && (
                <span className="text-[12px]" style={{ color: BP.green }}>
                  Clé copiée
                </span>
              )}
            </div>

            <details className="text-[13px]" style={{ color: BP.muted }}>
              <summary>Scanner un QR code depuis un autre appareil</summary>
              {otpauth && <img src={qrDataUrl(otpauth)} alt="QR code 2FA" className="mx-auto mt-3 h-48 w-48 rounded bg-white p-2" />}
            </details>

            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Code à 6 chiffres"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className="h-14 text-center text-xl tracking-[0.4em] rounded-[14px] font-bold border-2 focus-visible:ring-0"
              style={{ background: softSurface(isDark), borderColor: BP.primary, color: textPrimary(isDark) }}
            />
            {error && (
              <p className="text-sm font-medium" style={{ color: BP.red }}>
                {error}
              </p>
            )}
            <button type="button" onClick={verify} disabled={busy} className={primaryButton} style={{ background: BP.primary }}>
              {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
              Activer
            </button>
          </div>
        )}

        {step === "backup" && (
          <div className="flex-1 space-y-4">
            <p className="text-[13px] leading-relaxed" style={{ color: textPrimary(isDark) }}>
              Si tu perds ton téléphone, chacun de ces codes remplace une seule fois le code Google Authenticator.
              Note-les dans un endroit sûr : ils ne seront plus affichés.
            </p>
            <div className="grid grid-cols-2 gap-2 rounded-[14px] p-4" style={{ background: softSurface(isDark) }}>
              {backupCodes.map((c) => (
                <code key={c} className="text-center text-[15px] font-bold tracking-wider" style={{ color: textPrimary(isDark) }}>
                  {c}
                </code>
              ))}
            </div>
            <button type="button" onClick={onDone} className={primaryButton} style={{ background: BP.primary }}>
              J&apos;ai noté mes codes, continuer
            </button>
          </div>
        )}

        {step !== "backup" && (
          <button
            type="button"
            onClick={onLogout}
            className="mt-6 flex items-center justify-center gap-2 text-[14px] font-medium"
            style={{ color: BP.muted }}
          >
            <LogOut className="w-4 h-4" />
            Se déconnecter
          </button>
        )}
      </div>
    </div>
  )
}
