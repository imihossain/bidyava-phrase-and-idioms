"use client";
/* 07 Sign up — name + email + password (min 8, letter + number) or Google. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { useSignUp } from "@/lib/api/hooks";
import { pwValid, readOnboard } from "@/lib/onboard";
import { StepBar } from "../onboarding/steps";
import { AuthAlert, Field, GoogleBtn, OrLine, PwInput, Strength } from "../auth-ui";

export default function SignUp() {
  const { t, say, lang, voice } = useI18n();
  const router = useRouter();
  const m = useSignUp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [touched, setTouched] = useState(false);
  const pitch = say("auth.signup_pitch");
  const weak = touched && !pwValid(pw);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!pwValid(pw) || !name.trim()) return;
    const o = readOnboard();
    m.mutate(
      { name: name.trim(), email: email.trim(), password: pw, track: o.track, level: o.level, dailyGoal: o.dailyGoal, uiLang: lang, voice, reminderEnabled: o.reminder, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone },
      { onSuccess: () => router.push("/welcome") },
    );
  };
  return (
    <>
      <StepBar n={3} back="/onboarding/level" />
      <form className="content" style={{ gap: 14 }} onSubmit={submit} noValidate>
        <div className="col g6"><h1 className="h1">{pitch.title}</h1>{pitch.body && <p className="body">{pitch.body}</p>}</div>
        <div className="fields">
          <Field icon="user"><input value={name} onChange={(e) => setName(e.target.value)} placeholder={t("Your name", "তোমার নাম")} autoComplete="name" required /></Field>
          <Field icon="mail"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t("Email", "ইমেইল")} autoComplete="email" required /></Field>
          <PwInput value={pw} onChange={setPw} placeholder={t("Password", "পাসওয়ার্ড")} autoComplete="new-password" err={weak} />
        </div>
        <Strength pw={pw} />
        {weak && !pw && <div className="err-text">{say("auth.password_weak").title}</div>}
        <AuthAlert error={m.error} />
        <button className="btn" disabled={m.isPending}>{m.isPending ? t("Creating…", "খোলা হচ্ছে…") : t("Create free account", "ফ্রি অ্যাকাউন্ট খুলি")}</button>
        <OrLine />
        <GoogleBtn next="/welcome" />
        <div className="spacer" />
        <div className="cap center">{t("Already have an account?", "আগে থেকেই অ্যাকাউন্ট আছে?")} <Link href="/login" className="link">{t("Log in", "লগ ইন করো")}</Link></div>
        <div className="cap center" style={{ fontSize: 12 }}>
          {t("By continuing you agree to the", "চালিয়ে গেলে তুমি মেনে নিচ্ছো আমাদের")} <b>{t("Terms", "শর্তাবলি")}</b> {t("and", "আর")} <b>{t("Privacy Policy", "প্রাইভেসি পলিসি")}</b>{t(".", "।")}
        </div>
      </form>
    </>
  );
}
