"use client";
/* A1 Dashboard — KPIs, active users chart, learners by track, content health, top missions. */
import Link from "next/link";
import { Progress } from "@/components/art";
import { APage, BnText, Kpi, StatusTag } from "@/components/admin";
import { ErrorState, Loading } from "@/components/kit";
import { useAdminStats } from "@/lib/api/hooks";

const W = 720, H = 230, PAD = 8;
const TRACK: Record<string, [string, string]> = { ENGLISH: ["English", "var(--en)"], MIXED: ["Mixed", "var(--mix)"], BANGLA: ["বাংলা", "var(--bn)"] };

function Chart({ a, b }: { a: number[]; b: number[] }) {
  const mx = Math.max(1, ...a) * 1.15;
  const pts = (s: number[]) => s.map((v, i) => `${(PAD + (i * (W - 2 * PAD)) / Math.max(1, s.length - 1)).toFixed(1)},${(H - PAD - (v / mx) * (H - 2 * PAD)).toFixed(1)}`).join(" ");
  const line = pts(a);
  return (
    <svg width="100%" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ height: H, display: "block" }} role="img" aria-label="Daily active users and goal reached, last 14 days">
      {[40, 95, 150, 205].map((y) => <line key={y} x1={0} x2={W} y1={y} y2={y} stroke="#EEE9DF" strokeDasharray="3 4" />)}
      <defs><linearGradient id="dau" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#0E7C66" stopOpacity=".22" /><stop offset="1" stopColor="#0E7C66" stopOpacity="0" /></linearGradient></defs>
      <polygon points={`${PAD},${H - PAD} ${line} ${W - PAD},${H - PAD}`} fill="url(#dau)" />
      <polyline points={line} fill="none" stroke="#0E7C66" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <polyline points={pts(b)} fill="none" stroke="#F5A524" strokeWidth={2.5} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

const Key = ({ c, l }: { c: string; l: string }) => <span className="row g6"><i style={{ width: 10, height: 10, borderRadius: 3, background: c }} />{l}</span>;

export default function Dashboard() {
  const q = useAdminStats();
  if (q.isError) return <APage crumb="Overview" title="Dashboard"><ErrorState error={q.error} retry={() => q.refetch()} /></APage>;
  if (!q.data) return <APage crumb="Overview" title="Dashboard"><Loading /></APage>;
  const s = q.data;
  const f = (v: number) => v.toLocaleString("en-US");
  const tTotal = Math.max(1, s.byTrack.reduce((a, b) => a + b.count, 0));
  const d = s.dailyActive;
  const ticks = d.filter((_, i) => i % Math.max(1, Math.floor((d.length - 1) / 4)) === 0 || i === d.length - 1).slice(0, 5);
  const health: [string, number, string, string][] = [
    ["Items without audio", s.content.itemsWithoutAudio, "gray", "/admin/items"],
    ["Items without examples", s.content.itemsWithoutExamples, "warn", "/admin/items"],
    ["Questions in draft", s.content.draftQuestions, "warn", "/admin/questions"],
    ["Unpublished items", s.content.items - s.content.publishedItems, "gray", "/admin/items?status=DRAFT"],
  ];
  return (
    <APage crumb="Overview" title="Dashboard">
      <div className="agrid k4">
        <Kpi label="Active today" value={f(s.users.activeToday)} icon="users" sub={`${f(s.users.activeLast7d)} in the last 7 days`} />
        <Kpi label="New sign-ups · 7d" value={f(s.users.newLast7d)} icon="plus" sub={`${f(s.users.total)} learners in total`} />
        <Kpi label="Exam attempts · 7d" value={f(s.engagement.examAttempts7d)} icon="clipboard" sub={`${f(s.engagement.practiceSessions7d)} practice sessions`} />
        <Kpi label="Mission completion" value={`${Math.round(s.engagement.missionCompletionRate * (s.engagement.missionCompletionRate <= 1 ? 100 : 1))}%`} icon="flag"
          sub={`${f(s.engagement.certificatesIssued)} certificates · ${f(s.engagement.certificateShares)} shares`} />
      </div>
      <div className="acols" style={{ alignItems: "stretch" }}>
        <div className="panel" style={{ flex: 1.6 }}>
          <div className="row between wrap g8">
            <div><div className="h3">Active users</div><div className="cap">Last {d.length} days</div></div>
            <div className="row g16 cap"><Key c="var(--brand)" l="Daily active" /><Key c="var(--accent)" l="Reached daily goal" /></div>
          </div>
          <Chart a={d.map((x) => x.users)} b={d.map((x) => x.goalReached)} />
          <div className="row between cap" style={{ fontSize: 11 }}>{ticks.map((x) => <span key={x.date}>{new Date(x.date).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span>)}</div>
        </div>
        <div className="panel" style={{ flex: 1 }}>
          <div className="h3">Learners by track</div>
          <div className="row" style={{ height: 14, borderRadius: 7, overflow: "hidden" }}>
            {s.byTrack.map((t) => <div key={t.track} style={{ width: `${(t.count / tTotal) * 100}%`, height: "100%", background: TRACK[t.track]?.[1] }} />)}
          </div>
          {s.byTrack.map((t) => (
            <div key={t.track} className="row between">
              <span className="row g8 body" style={{ color: "var(--ink)" }}><i style={{ width: 10, height: 10, borderRadius: 3, background: TRACK[t.track]?.[1] }} /><BnText s={TRACK[t.track]?.[0] ?? t.track} /></span>
              <b>{Math.round((t.count / tTotal) * 100)}% <span className="cap">· {f(t.count)}</span></b>
            </div>
          ))}
          <div className="divider" />
          <div className="h3">Content health</div>
          {health.map(([l, v, c, href]) => (
            <Link key={l} href={href} className="row between"><span className="body" style={{ color: "var(--ink-2)" }}>{l}</span><span className={`tag ${v ? c : "ok"}`}>{f(v)}</span></Link>
          ))}
        </div>
      </div>
      <div className="panel">
        <div className="row between"><div className="h3">Top missions</div><Link href="/admin/missions" className="cap brand-t" style={{ fontWeight: 700 }}>View all</Link></div>
        <div className="twrap">
          <table className="tbl">
            <thead><tr><th>Mission</th><th>Joined</th><th style={{ width: 300 }}>Completion</th><th>Status</th></tr></thead>
            <tbody>
              {s.topMissions.map((m) => (
                <tr key={m.id}>
                  <td><Link href={`/admin/missions/${m.id}`}><BnText s={m.titleBn || m.titleEn} b /></Link><div className="cap">{m.titleEn}</div></td>
                  <td>{f(m.joined)}</td>
                  <td><div className="row g10"><div className="grow"><Progress pct={m.completionRate * (m.completionRate <= 1 ? 100 : 1)} /></div><b>{Math.round(m.completionRate * (m.completionRate <= 1 ? 100 : 1))}%</b></div></td>
                  <td><StatusTag s={m.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </APage>
  );
}
