"use client";
/* 07b Log in · 07c wrong password (fields shake, title in voice, body shuddho). */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Art } from "@/components/art";
import { BackBtn } from "@/components/kit";
import { useI18n } from "@/lib/i18n";
import { useSignIn } from "@/lib/api/hooks";
import { USE_MOCKS } from "@/lib/api";
import { AuthAlert, Field, GoogleBtn, OrLine, PwInput } from "../auth-ui";

function Login() {
  const { t, say } = useI18n();
  const router = useRouter();
  const next = useSearchParams().get("next") || "/home";
  const m = useSignIn();
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const title = say("auth.login_title");
  const bad = !!m.error;
  return (
    <>
      <div className="topbar"><BackBtn /><div className="grow" /></div>
      <form className="content" style={{ gap: 14 }} noValidate
        onSubmit={(e) => { e.preventDefault(); m.mutate({ email: email.trim(), password: pw }, { onSuccess: () => router.replace(next.startsWith("/") ? next : "/home") }); }}>
        {!bad && <div style={{ display: "grid", placeItems: "center", height: 128, borderRadius: 28, background: "var(--c-mint)" }}><Art name="padlock" size={118} /></div>}
        <div className="col g6"><h1 className="h1">{title.title}</h1>{title.body && <p className="body">{title.body}</p>}</div>
        <div key={m.failureCount + String(m.submittedAt)} className={`fields${bad ? " a-shake" : ""}`}>
          <Field icon="mail"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("Email", "ইমেইল")} autoComplete="email" required /></Field>
          <PwInput value={pw} onChange={setPw} placeholder={t("Password", "পাসওয়ার্ড")} autoComplete="current-password" err={bad} />
        </div>
        <AuthAlert error={m.error} />
        <div className="row" style={{ justifyContent: "flex-end", marginTop: -4 }}><Link href="/forgot" className="link" style={{ fontSize: 15 }}>{t("Forgot password?", "পাসওয়ার্ড ভুলে গেছো?")}</Link></div>
        <button className="btn" disabled={m.isPending || !email || !pw}>{m.isPending ? t("Logging in…", "লগ ইন হচ্ছে…") : t("Log in", "লগ ইন")}</button>
        {!bad && <><OrLine /><GoogleBtn next={next} /></>}
        {USE_MOCKS && <div className="cap center" style={{ fontSize: 12 }}>Demo: demo@phraseidioms.app / demo12345 · admin@phraseidioms.app / admin12345</div>}
        <div className="spacer" />
        <div className="cap center">{t("New here?", "নতুন এখানে?")} <Link href="/onboarding" className="link">{t("Create a free account", "ফ্রি অ্যাকাউন্ট খোলো")}</Link></div>
      </form>
    </>
  );
}

export default function LoginPage() {
  return <Suspense><Login /></Suspense>;
}
