"use client";
/* 07d Forgot password — Better Auth emails a reset link (1 h). */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Art } from "@/components/art";
import { Icon } from "@/components/icon";
import { BackBtn } from "@/components/kit";
import { useI18n } from "@/lib/i18n";
import { useRequestReset } from "@/lib/api/hooks";
import { AuthAlert } from "../auth-ui";

export default function Forgot() {
  const { t } = useI18n();
  const router = useRouter();
  const m = useRequestReset();
  const [email, setEmail] = useState("");
  return (
    <>
      <div className="topbar"><BackBtn href="/login" /><div className="grow" /></div>
      <form className="content" style={{ gap: 18 }} noValidate
        onSubmit={(e) => { e.preventDefault(); m.mutate({ email: email.trim(), redirectTo: `${location.origin}/reset-password` }, { onSuccess: () => router.push(`/forgot/sent?email=${encodeURIComponent(email.trim())}`) }); }}>
        <div style={{ display: "grid", placeItems: "center", height: 150, borderRadius: 28, background: "var(--c-peach)" }}><Art name="key" size={132} /></div>
        <div className="col g6"><h1 className="h1">{t("Forgot your password?", "পাসওয়ার্ড ভুলে গেছো?")}</h1>
          <p className="body">{t("No worries. Enter your email and we’ll send you a link to set a new password.", "কোনো চিন্তা নেই। তোমার ইমেইল দাও — নতুন পাসওয়ার্ড দেওয়ার একটা লিংক পাঠিয়ে দেবো।")}</p></div>
        <label className="input"><Icon name="mail" size={20} color="var(--brand)" /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("Email", "ইমেইল")} autoComplete="email" required /></label>
        <AuthAlert error={m.error} />
        <button className="btn" disabled={m.isPending || !email}><Icon name="send" size={18} sw={2.2} /> {t("Send link", "লিংক পাঠাও")}</button>
        <div className="spacer" />
        <div className="cap center">{t("Remembered it?", "মনে পড়ে গেছে?")} <Link href="/login" className="link">{t("Log in", "লগ ইন করো")}</Link></div>
      </form>
    </>
  );
}
