"use client";
/* 07f Set a new password — opened from the email link (?token=). */
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Icon } from "@/components/icon";
import { useToast } from "@/components/kit";
import { useI18n } from "@/lib/i18n";
import { useResetPassword } from "@/lib/api/hooks";
import { pwValid } from "@/lib/onboard";
import { ApiError } from "@/lib/api";
import { AuthAlert, PwInput, Strength } from "../auth-ui";

function Reset() {
  const { t, say } = useI18n();
  const router = useRouter();
  const toast = useToast();
  const token = useSearchParams().get("token") ?? "";
  const m = useResetPassword();
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const rules: [boolean, string][] = [
    [a.length >= 8, t("At least 8 characters", "কমপক্ষে ৮ অক্ষর")],
    [/[a-zA-Z]/.test(a) && /\d/.test(a), t("Letters and numbers", "অক্ষর আর সংখ্যা দুটোই")],
    [!!a && a === b, t("Both fields match", "দুই ঘরে একই পাসওয়ার্ড")],
  ];
  const ok = pwValid(a) && a === b;
  return (
    <>
      <div className="topbar"><div className="grow" /><Link href="/login" className="h3 muted">{t("Cancel", "বাতিল")}</Link></div>
      <form className="content" style={{ gap: 16 }} noValidate
        onSubmit={(e) => { e.preventDefault(); if (ok) m.mutate({ token, password: a }, { onSuccess: () => { toast({ title: say("auth.password_changed").title, body: say("auth.password_changed").body }); router.replace("/login"); } }); }}>
        <div className="sym xl" style={{ background: "var(--g-orange)" }}><Icon name="key" size={34} color="#fff" sw={2.2} /></div>
        <div className="col g6"><h1 className="h1">{t("Set a new password", "নতুন পাসওয়ার্ড দাও")}</h1>
          <p className="body">{t("Pick something you’ll remember but nobody else can guess.", "এমন কিছু দাও যা তুমি মনে রাখবে, কিন্তু অন্য কেউ আন্দাজ করতে পারবে না।")}</p></div>
        {!token && <AuthAlert error={new ApiError(400, "INVALID_TOKEN", "missing token", "auth.reset_expired")} />}
        <div className="fields">
          <PwInput value={a} onChange={setA} placeholder={t("New password", "নতুন পাসওয়ার্ড")} autoComplete="new-password" />
          <PwInput value={b} onChange={setB} placeholder={t("Repeat password", "আবার লেখো")} autoComplete="new-password" err={!!b && a !== b} />
        </div>
        <Strength pw={a} />
        <div className="card flat col g8" style={{ padding: "14px 16px" }}>
          {rules.map(([on, label]) => (
            <div key={label} className="row g8"><Icon name={on ? "check" : "x"} size={16} color={on ? "var(--ok)" : "var(--ink-3)"} sw={on ? 3 : 2.4} />
              <span className="cap" style={{ color: on ? "var(--ink)" : "var(--ink-3)" }}>{label}</span></div>
          ))}
        </div>
        <AuthAlert error={m.error} />
        <div className="spacer" />
        <button className="btn" disabled={!ok || !token || m.isPending}>{t("Change password", "পাসওয়ার্ড বদলাও")}</button>
      </form>
    </>
  );
}

export default function ResetPage() {
  return <Suspense><Reset /></Suspense>;
}
