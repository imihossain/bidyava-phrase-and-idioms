"use client";
/* 08 Welcome — greet in the user's voice, confirm the certificate name, first lesson. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Art, Confetti } from "@/components/art";
import { Icon } from "@/components/icon";
import { useI18n } from "@/lib/i18n";
import { useMe, useSession, useUpdateMe } from "@/lib/api/hooks";
import { readOnboard } from "@/lib/onboard";

export default function Welcome() {
  const { t, say } = useI18n();
  const router = useRouter();
  const session = useSession();
  const me = useMe(!!session.data);
  const update = useUpdateMe();
  const [name, setName] = useState("");
  useEffect(() => { if (me.data?.name) setName(me.data.name); }, [me.data?.name]);
  const first = (name || "").split(" ")[0] || t("friend", "বন্ধু");
  const w = say("auth.welcome_new", { name: first });
  const p = say("auth.name_prompt");
  const go = () => {
    const done = () => router.push("/practice?mode=FLASHCARD&count=5&start=1");
    // onboarding choices (already sent with email sign-up; Google sign-up gets them here) + the certificate name
    const o = readOnboard();
    const nm = name.trim();
    update.mutate(
      { onboarded: true, track: o.track, level: o.level, dailyGoal: o.dailyGoal, reminderEnabled: o.reminder, ...(nm && nm !== me.data?.name ? { name: nm } : {}) },
      { onSuccess: done, onError: done },
    );
  };
  return (
    <>
      <div className="topbar" style={{ justifyContent: "flex-end" }}><Link href="/home" className="h3 muted">{t("Later", "পরে")}</Link></div>
      <div className="content" style={{ gap: 22 }}>
        <div style={{ height: 240, borderRadius: 32, background: "linear-gradient(160deg,var(--c-lemon),var(--c-peach))", position: "relative", overflow: "hidden", display: "grid", placeItems: "center" }}>
          <Confetti /><Art name="waveHand" size={150} />
        </div>
        <div className="col g8"><h1 className="h1">{w.title}</h1>{w.body && <p className="body">{w.body}</p>}</div>
        <div className="col g8"><label className="h3" htmlFor="nm">{p.title}</label>
          <div className="input"><Icon name="user" size={20} color="var(--brand)" /><input id="nm" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></div>
          <div className="cap">{t("This name goes on your certificates — you can change it later in your profile.", "সার্টিফিকেটে এই নামটাই থাকবে — পরে প্রোফাইল থেকে বদলানো যাবে।")}</div></div>
      </div>
      <div className="bottom"><button type="button" className="btn" onClick={go} disabled={update.isPending}>{t("Learn my first 5", "প্রথম ৫টা শিখি")} <Icon name="arrow" size={20} /></button></div>
    </>
  );
}
