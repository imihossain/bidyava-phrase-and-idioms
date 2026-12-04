"use client";
/* A4 Bulk import — upload CSV → validate (dry run) → fix errors → import. */
import { useMemo, useRef, useState } from "react";
import type { AdminImportResponse } from "@phrase/shared/api";
import { APage, BnText, Btn, Kpi, LangTag } from "@/components/admin";
import { Icon } from "@/components/icon";
import { Toggle, useToast } from "@/components/kit";
import { useAdminImport } from "@/lib/api/hooks";

const HEADER = "lang,type,text,meaning_en,meaning_bn,difficulty,category,example,example_translation,explanation,origin,pronunciation,status";
const TEMPLATE = `${HEADER}\nEN,IDIOM,Over the moon,Extremely happy,অত্যন্ত খুশি,BEGINNER,emotions,She was over the moon about the news.,খবরটা শুনে সে আনন্দে আত্মহারা।,,,,DRAFT\n`;

/** Minimal RFC-4180 parser (quotes, escaped quotes, CRLF). Only used for the preview table. */
function parseCsv(src: string): string[][] {
  const out: string[][] = []; let row: string[] = []; let cell = ""; let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) { if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && src[i + 1] === "\n") i++; row.push(cell); out.push(row); row = []; cell = ""; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); out.push(row); }
  return out.filter((r) => r.some((x) => x.trim()));
}

type Filter = "ALL" | "ERR" | "OK";

export default function BulkImport() {
  const toast = useToast();
  const imp = useAdminImport();
  const file = useRef<HTMLInputElement>(null);
  const [csv, setCsv] = useState("");
  const [name, setName] = useState("");
  const [publish, setPublish] = useState(false);
  const [check, setCheck] = useState<AdminImportResponse | null>(null);
  const [done, setDone] = useState<AdminImportResponse | null>(null);
  const [f, setF] = useState<Filter>("ALL");

  const rows = useMemo(() => {
    const all = parseCsv(csv);
    const head = (all[0] ?? []).map((h) => h.trim().toLowerCase());
    const col = (r: string[], k: string) => r[head.indexOf(k)] ?? "";
    return all.slice(1).map((r, i) => ({ n: i + 2, text: col(r, "text"), lang: col(r, "lang").toUpperCase(), mbn: col(r, "meaning_bn"), men: col(r, "meaning_en"), cat: col(r, "category") }));
  }, [csv]);
  const errs = new Map((check?.errors ?? []).map((e) => [e.row, e.message]));
  const shown = rows.filter((r) => (f === "ALL" ? true : f === "ERR" ? errs.has(r.n) : !errs.has(r.n)));
  const valid = rows.length - errs.size;
  const step = done ? 3 : check ? 2 : 1;

  const load = (text: string, n: string) => { setCsv(text); setName(n); setCheck(null); setDone(null); setF("ALL"); };
  const validate = () => imp.mutate({ csv, dryRun: true, publish }, { onSuccess: (r) => { setCheck(r); setF(r.errors.length ? "ERR" : "ALL"); }, onError: (e) => toast({ title: "Validation failed", body: e.message, icon: "x" }) });
  const run = () => imp.mutate({ csv, dryRun: false, publish }, {
    onSuccess: (r) => { setDone(r); toast({ title: `Imported ${r.created + r.updated} rows`, icon: "check" }); },
    onError: (e) => toast({ title: "Import failed", body: e.message, icon: "x" }),
  });
  const download = (text: string, fn: string) => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" })); a.download = fn; a.click(); URL.revokeObjectURL(a.href); };
  const Step = ({ i, l }: { i: number; l: string }) => <div className={`step${step > i ? " done" : step === i ? " on" : ""}`}><i>{step > i ? "✓" : i}</i>{l}</div>;

  return (
    <APage crumb="Content / Bulk import" title="Bulk import" actions={<Btn kind="ghost" icon="download" onClick={() => download(TEMPLATE, "phrase-idioms-template.csv")}>Download template</Btn>}>
      <div className="panel row g20" style={{ padding: "16px 22px", flexDirection: "row", alignItems: "center" }}>
        <Step i={1} l="Upload" /><span style={{ flex: 1, height: 2, background: step > 1 ? "var(--ok)" : "var(--line)" }} />
        <Step i={2} l="Validate" /><span style={{ flex: 1, height: 2, background: step > 2 ? "var(--ok)" : "var(--line)" }} />
        <Step i={3} l="Import" />
      </div>
      <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const fl = e.dataTransfer.files[0]; if (fl) fl.text().then((t) => load(t, fl.name)); }}>
        <div className="icotile" style={{ width: 52, height: 52, background: "#fff" }}><Icon name="file" size={26} color="var(--brand)" /></div>
        <div className="grow" style={{ minWidth: 0 }}>
          <div className="h3 clamp1">{name || "Drop a CSV here"}</div>
          <div className="cap">{csv ? `${rows.length} rows · ${(new Blob([csv]).size / 1024).toFixed(0)} KB` : `Header: ${HEADER}`}</div>
        </div>
        <input ref={file} type="file" accept=".csv,text/csv" hidden onChange={(e) => { const fl = e.target.files?.[0]; if (fl) fl.text().then((t) => load(t, fl.name)); e.target.value = ""; }} />
        <Btn kind="sec sm" icon="upload" onClick={() => file.current?.click()}>{csv ? "Replace file" : "Choose file"}</Btn>
      </div>
      {!csv && <textarea className="area" rows={5} style={{ width: "100%", border: 0, boxShadow: "0 0 0 1px var(--line) inset", borderRadius: 12, padding: 12, font: "inherit", fontSize: 13 }} placeholder="…or paste CSV text here" aria-label="CSV text" onChange={(e) => load(e.target.value, "Pasted CSV")} />}
      {csv && (
        <div className="row g16 wrap" style={{ alignItems: "stretch" }}>
          <div style={{ width: 200 }}><Kpi label="Rows" value={rows.length} /></div>
          <div style={{ width: 200 }}><Kpi label="Valid rows" value={check ? valid : "—"} color="var(--ok)" /></div>
          <div style={{ width: 200 }}><Kpi label="Errors" value={check ? check.errors.length : "—"} color="var(--bad)" /></div>
          {done && <div style={{ width: 240 }}><Kpi label="Imported" value={`${done.created} new · ${done.updated} upd.`} sub={`${done.skipped} skipped`} /></div>}
          <div className="grow" />
          <div className="col g8" style={{ justifyContent: "flex-end" }}>
            <label className="row g8 cap" style={{ color: "var(--ink)" }}><Toggle on={publish} onChange={setPublish} label="Publish on import" />Publish valid rows immediately</label>
            <div className="row g8">
              {check && check.errors.length > 0 && <Btn kind="sec" icon="download" onClick={() => download(["row,problem", ...check.errors.map((e) => `${e.row},"${e.message.replace(/"/g, '""')}"`)].join("\n"), "import-errors.csv")}>Download errors</Btn>}
              {!check ? <Btn icon="check" disabled={imp.isPending} onClick={validate}>Validate</Btn>
                : <Btn icon="upload" disabled={imp.isPending || valid === 0 || !!done} onClick={run}>{done ? "Imported" : `Import ${valid} rows`}</Btn>}
            </div>
          </div>
        </div>
      )}
      {csv && rows.length > 0 && (
        <div className="panel" style={{ padding: 0, overflow: "hidden" }}>
          <div className="row g8" style={{ padding: "12px 16px" }}>
            {([["ALL", `All ${rows.length}`], ["ERR", `Errors ${errs.size}`], ["OK", `Valid ${valid}`]] as [Filter, string][]).map(([k, l]) => (
              <button key={k} type="button" className={`chip${f === k ? " on" : ""}`} disabled={!check && k !== "ALL"} onClick={() => setF(k)}>{l}</button>
            ))}
          </div>
          <div className="twrap">
            <table className="tbl">
              <thead><tr><th>Row</th><th /><th>text</th><th>lang</th><th>meaning_bn</th><th>meaning_en</th><th>category</th><th>Problem</th></tr></thead>
              <tbody>
                {shown.slice(0, 200).map((r) => {
                  const e = errs.get(r.n);
                  return (
                    <tr key={r.n} className={e ? "err" : ""}>
                      <td className="cap">{r.n}</td>
                      <td>{check ? <Icon name={e ? "x" : "check"} size={15} color={e ? "var(--bad)" : "var(--ok)"} sw={3} /> : null}</td>
                      <td><BnText s={r.text} b /></td><td>{r.lang === "EN" || r.lang === "BN" ? <LangTag l={r.lang} /> : r.lang}</td>
                      <td className="bn ell">{r.mbn}</td><td className="ell">{r.men || <span style={{ color: "var(--bad)" }}>— empty —</span>}</td><td>{r.cat}</td>
                      <td style={{ color: "var(--bad)", fontWeight: 600, fontSize: 12.5 }}>{e ?? ""}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </APage>
  );
}
