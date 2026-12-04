"use client";
/* 07e Reset link sent — resend after 60 s. */
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Art } from "@/components/art";
import { Icon } from "@/components/icon";
import { BackBtn, useToast } from "@/components/kit";
import { mmss, useI18n } from "@/lib/i18n";
import { useRequestReset } from "@/lib/api/hooks";

function Sent() {
  const { t, n, say } = useI18n();
  const email = useSearchParams().get("email") ?? "";
  const m = useRequestReset();
  const toast = useToast();
  const [left, setLeft] = useState(60);
  useEffect(() => {
    if (left <= 0) return;
    const h = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(h);
  }, [left]);
  const msg = say("auth.reset_sent", { email: "\u0000" });
  const [pre, post] = (msg.body ?? "").split("\u0000");
  return (
    <>
      <div className="topbar"><BackBtn href="/forgot" /><div className="grow" /></div>
      <div className="content" style={{ gap: 18, alignItems: "center", textAlign: "center" }}>
        <div style={{ display: "grid", placeItems: "center", width: "100%", height: 210, borderRadius: 30, background: "var(--c-sky)" }}><Art name="envelope" size={170} /></div>
        <div className="col g8"><h1 className="h1">{msg.title}</h1>
          <p className="body">{pre}<b style={{ color: "var(--ink)" }}>{email}</b>{post}</p></div>
        <div className="card flat row g10" style={{ width: "100%", textAlign: "left", padding: "12px 14px" }}><Icon name="info" size={18} color="var(--ink-3)" />
          <span className="cap grow">{t("No email? Check your spam or promotions folder too.", "মেইল না পেলে স্প্যাম বা প্রোমোশন ফোল্ডারটাও একবার দেখো।")}</span></div>
      </div>
      <div className="bottom">
        <a className="btn" href="mailto:"><Icon name="mail" size={18} sw={2.2} /> {t("Open mail app", "মেইল অ্যাপ খোলো")}</a>
        <button type="button" className="btn ghost" disabled={left > 0 || m.isPending} style={left > 0 ? { background: "transparent", color: "var(--ink-3)" } : undefined}
          onClick={() => m.mutate({ email, redirectTo: `${location.origin}/reset-password` }, { onSuccess: () => { setLeft(60); toast({ title: say("auth.reset_sent", { email }).title, icon: "mail" }); } })}>
          {t("Send again", "আবার পাঠাও")}{left > 0 ? ` · ${n(mmss(left))}` : ""}
        </button>
      </div>
    </>
  );
}

export default function SentPage() {
  return <Suspense><Sent /></Suspense>;
}
