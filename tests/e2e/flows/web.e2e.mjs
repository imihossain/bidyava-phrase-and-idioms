// Web e2e against the real stack: web :3000 (http mode) -> /api rewrite -> API :4000 -> Postgres (seeded).
// Asserts on DOM text and network responses only (no screenshots).
import { chromium } from "playwright-core";

const WEB = "http://localhost:3000";
const results = [];
const net = [];
let page, ctx, browser;

const log = (...a) => console.log(...a);
function ok(name, cond, detail = "") {
  results.push({ name, pass: !!cond, detail });
  log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) throw new Error(`step failed: ${name} ${detail}`);
}
async function step(name, fn) {
  try { await fn(); } catch (e) {
    if (!results.find((r) => r.name === name && !r.pass)) results.push({ name, pass: false, detail: String(e.message).slice(0, 300) });
    log(`FAIL  ${name} — ${String(e.message).slice(0, 400)}`);
    try { log("   url:", page.url()); log("   body:", (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 600)); } catch {}
  }
}
const apiJson = (urlPart, method = "GET") => { const p = page.waitForResponse((r) => r.url().includes(urlPart) && r.request().method() === method, { timeout: 30000 }); p.catch(() => {}); return p; };
const me = async () => (await page.request.get(`${WEB}/api/v1/me`)).json();
const text = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");

async function answerVisibleQuestion() {
  // flashcard
  const show = page.getByRole("button", { name: /Show answer/ });
  if (await show.isVisible().catch(() => false)) {
    await show.click();
    await page.getByRole("button", { name: /^Good/ }).first().click();
    return "flashcard";
  }
  const radios = page.locator('[role="radiogroup"] button[role="radio"]:enabled');
  if (await radios.count()) { await radios.first().click(); return "mcq"; }
  const chips = page.locator("button.chip[aria-pressed]:enabled");
  if (await chips.count()) { await chips.first().click(); return "blank-chip"; }
  const pairs = page.locator("button.opt[aria-pressed]:enabled");
  const n = await pairs.count();
  if (n >= 2) {
    const half = n / 2;
    for (let i = 0; i < half; i++) { await pairs.nth(i).click(); await page.locator("button.opt[aria-pressed]:enabled").nth(half).click().catch(() => {}); }
    return "match";
  }
  const input = page.locator("input[type=text], textarea").first();
  if (await input.isVisible().catch(() => false)) { await input.fill("something"); return "typed"; }
  return "none";
}

async function main() {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript(() => { try { if (!localStorage.getItem("phrase.uiLang")) localStorage.setItem("phrase.uiLang", "EN"); } catch {} });
  page = await ctx.newPage();
  page.on("response", (r) => { if (r.url().includes("/api/")) net.push(`${r.request().method()} ${r.status()} ${r.url().replace(WEB, "")}`); });
  page.on("pageerror", (e) => log("   [pageerror]", e.message.slice(0, 200)));

  const email = `e2e-${Date.now()}@example.com`;
  let xpAfterOnboarding = 0;

  await step("sign up + onboarding saved", async () => {
    await page.goto(`${WEB}/onboarding/track`);
    await page.getByRole("radio", { name: /English/ }).first().click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForURL(/onboarding\/level/);
    await page.getByRole("radio", { name: /20/ }).first().click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.waitForURL(/\/signup/);
    await page.getByPlaceholder("Your name").fill("Tanvir Ahmed");
    await page.getByPlaceholder("Email").fill(email);
    await page.getByPlaceholder("Password").fill("password123");
    const su = apiJson("/api/auth/sign-up/email", "POST");
    await page.getByRole("button", { name: /Create free account/ }).click();
    const r = await su;
    ok("sign-up POST /api/auth/sign-up/email", r.status() === 200, `status ${r.status()}`);
    const setCookie = (await r.allHeaders())["set-cookie"] ?? "";
    ok("Better Auth session cookie set through the /api rewrite", /better-auth\.session_token/.test(setCookie));
    await page.waitForURL(/\/welcome/);
    const patch = apiJson("/api/v1/me", "PATCH");
    await page.getByRole("button", { name: /Learn my first 5/ }).click();
    const pr = await patch;
    ok("welcome PATCH /me", pr.status() === 200, `status ${pr.status()}`);
    const m = await me();
    ok("GET /me reflects onboarding (track/goal/onboarded/uiLang)", m.track === "ENGLISH" && m.dailyGoal === 20 && m.onboarded === true && m.uiLang === "EN" && m.name === "Tanvir Ahmed",
      JSON.stringify({ track: m.track, dailyGoal: m.dailyGoal, onboarded: m.onboarded, uiLang: m.uiLang, reminderEnabled: m.reminderEnabled }));
    xpAfterOnboarding = m.xp.xp;
  });

  await step("first practice session (flashcards) answered + finished, XP up", async () => {
    await page.waitForURL(/\/practice\/s\//, { timeout: 30000 });
    const before = (await me()).xp.xp;
    let kinds = [];
    for (let i = 0; i < 12 && /\/practice\/s\/[^/]+$/.test(new URL(page.url()).pathname); i++) {
      await page.waitForTimeout(400);
      const ctr = (await text()).match(/(\d+)\/(\d+)/);
      if (i > 0 && ctr && kinds.length >= Number(ctr[2])) break;
      const ans = apiJson("/answers", "POST");
      const k = await answerVisibleQuestion();
      kinds.push(k);
      if (k !== "flashcard") { await page.getByRole("button", { name: /^Check/ }).click(); }
      const r = await ans; if (r.status() !== 200) throw new Error("answer status " + r.status());
      const cont = page.getByRole("button", { name: /^(Continue|Got it|Next)/ });
      if (k !== "flashcard" && await cont.isVisible().catch(() => false)) await cont.click();
    }
    await page.waitForURL(/\/summary/, { timeout: 20000 });
    await page.waitForResponse((r) => r.url().includes("/finish") && r.status() === 200, { timeout: 20000 }).catch(() => null);
    await page.waitForTimeout(800);
    const after = (await me()).xp.xp;
    const body = await text();
    ok("practice summary shows XP", /XP/.test(body), body.slice(0, 160));
    ok("XP went up after practice", after > before, `${before} -> ${after} (answers: ${kinds.join(",")})`);
  });

  await step("home shows real data", async () => {
    const home = apiJson("/api/v1/home");
    await page.goto(`${WEB}/home`);
    const r = await home;
    const h = await r.json();
    await page.waitForTimeout(800);
    const body = await text();
    ok("GET /api/v1/home 200", r.status() === 200);
    ok("home DOM shows the user's first name and daily goal", body.includes(h.user.firstName) && body.includes(String(h.goal.target)), `firstName=${h.user.firstName} goal=${h.goal.answered}/${h.goal.target}`);
    ok("home DOM shows the idiom of the day from the API", !h.dailyItem || body.includes(h.dailyItem.text), h.dailyItem?.text ?? "none");
  });

  await step("library: category -> item detail", async () => {
    const cats = apiJson("/api/v1/categories");
    await page.goto(`${WEB}/learn`);
    const c = await (await cats).json();
    const first = c.items.find((x) => x.itemCount > 0);
    ok("categories carry learnedCount/masteredCount", "learnedCount" in first && "masteredCount" in first, `${first.slug}: ${first.learnedCount}/${first.itemCount}`);
    const items = apiJson("/api/v1/items");
    await page.getByText(first.nameEn, { exact: true }).first().click();
    const list = await (await items).json();
    ok("items list loaded", list.items.length > 0, `${list.items.length} items`);
    const it = list.items[0];
    const detail = apiJson(`/api/v1/items/${it.slug}`);
    await page.getByText(it.text, { exact: true }).first().click();
    const d = await (await detail).json();
    await page.waitForTimeout(500);
    const body = await text();
    ok("item detail DOM shows text + meaning", body.includes(d.text) && body.includes(d.meaningEn.slice(0, 20)), d.text);
    const learned = apiJson(`/learned`, "POST"); learned.catch(() => {});
    await page.getByRole("button", { name: /^(Mark learned|Learned)$/ }).click();
    ok("mark learned POST 200", (await learned).status() === 200);
  });

  await step("exam: start, answer, submit, result", async () => {
    await page.goto(`${WEB}/exams`);
    await page.getByText(/WEEKLY CHALLENGE/i).first().waitFor({ timeout: 30000 }).catch(() => {});
    const list = await text();
    ok("exam list shows the weekly challenge hero", /WEEKLY CHALLENGE/i.test(list) && /ends in \d+d \d+h/.test(list), (list.match(/ends in \d+d \d+h/) ?? [""])[0]);
    await page.goto(`${WEB}/exams/english-idioms-basics`);
    const start = apiJson("/attempts", "POST");
    await page.getByRole("button", { name: /Start exam|Resume exam/ }).click();
    const sr = await start;
    ok("POST /exams/:id/attempts", [200, 201].includes(sr.status()), `status ${sr.status()}`);
    const a = await sr.json();
    await page.waitForURL(/\/exams\/attempt\//);
    for (let i = 0; i < a.questions.length; i++) {
      await page.waitForTimeout(150);
      await answerVisibleQuestion();
      const next = page.getByRole("button", { name: /^Next/ });
      if (await next.isVisible().catch(() => false)) await next.click(); else break;
    }
    await page.getByRole("button", { name: /^Submit/ }).first().click();
    const sub = apiJson("/submit", "POST");
    await page.getByRole("button", { name: /Submit now/ }).click();
    const s = await sub;
    const res = await s.json();
    ok("POST /exam-attempts/:id/submit graded", s.status() === 200 && res.status === "SUBMITTED" && res.result, `score ${res.result?.score}/${res.result?.totalMarks} (${res.result?.percentage}%)`);
    await page.waitForURL(/\/result/);
    await page.getByText(/%/).first().waitFor({ timeout: 30000 }).catch(() => {});
    const body = await text();
    ok("result page shows the score", body.includes(`${Math.round(res.result.percentage)}%`) || body.includes(String(res.result.score)), body.slice(0, 200));
  });

  await step("mission join", async () => {
    await page.goto(`${WEB}/missions/7-day-english-starter`);
    const join = apiJson("/join", "POST");
    await page.getByRole("button", { name: /Join mission/ }).click();
    const j = await join;
    ok("POST /missions/:id/join", [200, 201].includes(j.status()), `status ${j.status()}`);
    await page.waitForURL(/\/missions\/today/);
    await page.getByText(/Day 1/).first().waitFor({ timeout: 30000 }).catch(() => {});
    const body = await text();
    ok("today's mission page shows Day 1", /Day 1/.test(body), body.slice(0, 160));
  });

  await step("settings: reminder toggle saved on the account", async () => {
    await page.goto(`${WEB}/settings`);
    const before = (await me()).reminderEnabled;
    const p = apiJson("/api/v1/me", "PATCH");
    await page.getByRole("switch", { name: /Daily reminder/ }).first().click().catch(async () => page.getByLabel(/Daily reminder/).first().click());
    const r = await (await p).json();
    ok("reminder toggle PATCH /me reminderEnabled", r.reminderEnabled === !before, `${before} -> ${r.reminderEnabled}`);
  });

  await step("sign out", async () => {
    const out = await page.request.post(`${WEB}/api/auth/sign-out`, { data: {}, headers: { origin: WEB } });
    ok("POST /api/auth/sign-out", out.status() === 200);
    const s = await (await page.request.get(`${WEB}/api/auth/get-session`)).json();
    ok("session gone", s === null);
  });

  await step("login as demo -> certificates -> share sheet", async () => {
    await ctx.clearCookies();
    await page.goto(`${WEB}/login`);
    await page.getByPlaceholder(/Email/).fill("demo@phraseidioms.app");
    await page.locator("input[type=password]").fill("demo12345");
    const si = apiJson("/api/auth/sign-in/email", "POST");
    await page.getByRole("button", { name: /^Log in/ }).click();
    ok("sign-in 200", (await si).status() === 200);
    await page.waitForURL(/\/home/);
    const certs = apiJson("/api/v1/certificates");
    await page.goto(`${WEB}/certificates`);
    const list = await (await certs).json();
    const c = list.items.find((x) => x.code === "PI-NPYM-58");
    ok("demo has certificate PI-NPYM-58", !!c, list.items.map((x) => x.code).join(","));
    await page.waitForTimeout(600);
    await page.locator(`a[href="/certificates/${c.id}"]`).first().click();
    await page.waitForURL(new RegExp(`/certificates/${c.id}`));
    const links = apiJson("/share-links");
    await page.getByRole("button", { name: /^(Share|শেয়ার করো)$/ }).last().click();
    const l = await (await links).json();
    await page.waitForTimeout(500);
    const caption = await page.getByLabel(/^(Caption|ক্যাপশন)$/).inputValue();
    ok("share sheet caption from the API", caption.length > 40 && caption.includes("PI-NPYM-58") === l.caption.includes("PI-NPYM-58") && caption.slice(0, 30) === l.caption.slice(0, 30), caption.slice(0, 80).replace(/\n/g, " "));
    ok("share links present", l.linkedinPost.startsWith("https://www.linkedin.com/") && l.facebook.startsWith("https://www.facebook.com/sharer") && l.linkedinAddToProfile.includes("linkedin.com"), l.url);
    const popup = ctx.waitForEvent("page", { timeout: 10000 }); popup.catch(() => {});
    const logged = apiJson("/shares", "POST"); logged.catch(() => {});
    await page.getByRole("dialog").getByRole("button", { name: /^LinkedIn$/ }).click();
    const pop = await popup;
    const lr = await logged;
    ok("LinkedIn button opens the linkedin post URL + logs the share", pop.url().includes("linkedin.com") && lr.status() === 201, `${pop.url().slice(0, 70)} · POST shares ${lr.status()}`);
    await pop.close();
  });

  await step("learner is blocked from /admin", async () => {
    const s = await (await page.request.get(`${WEB}/api/auth/get-session`)).json();
    await page.goto(`${WEB}/admin`);
    await page.waitForURL(/\/home/, { timeout: 15000 });
    const api = await page.request.get(`${WEB}/api/v1/admin/items`);
    ok("learner redirected from /admin to /home, admin API 403", api.status() === 403, `role=${s.user.role}, /api/v1/admin/items ${api.status()}`);
  });

  await step("public /v/PI-NPYM-58 + og image", async () => {
    const pctx = await browser.newContext();
    const p = await pctx.newPage();
    const res = await p.goto(`${WEB}/v/PI-NPYM-58`);
    const html = await res.text();
    ok("verify page server-rendered with Valid + holder name in the HTML", res.status() === 200 && html.includes("Valid certificate") && html.includes("Nusrat Jahan"), `status ${res.status()}`);
    ok("og:title meta from the API", /<meta property="og:title" content="Nusrat Jahan completed the [^"]+"/.test(html), (html.match(/og:title" content="([^"]+)"/) ?? [])[1]);
    await p.waitForTimeout(800);
    const body = (await p.locator("body").innerText()).replace(/\s+/g, " ");
    ok("verify DOM: Valid + name + covered topics + member since", body.includes("Valid certificate") && body.includes("Nusrat Jahan") && /member since \w+ \d{4}/.test(body) && body.includes("People & character"), (body.match(/member since \w+ \d{4}/) ?? [""])[0]);
    const og = await p.request.get(`${WEB}/v/PI-NPYM-58/opengraph-image`);
    const buf = await og.body();
    ok("og image 200 PNG", og.status() === 200 && og.headers()["content-type"] === "image/png" && buf.subarray(1, 4).toString() === "PNG", `${og.headers()["content-type"]} ${buf.length} bytes`);
    const nf = await p.goto(`${WEB}/v/PI-ZZZZ-22`);
    await p.waitForTimeout(800);
    ok("unknown code shows not found", /not found|couldn.t find|check/i.test(await p.locator("body").innerText()), `status ${nf.status()}`);
    await pctx.close();
  });

  await step("admin lists items; create exam + mission drafts", async () => {
    await ctx.clearCookies();
    await page.goto(`${WEB}/login`);
    await page.getByPlaceholder(/Email/).fill("admin@phraseidioms.app");
    await page.locator("input[type=password]").fill("admin12345");
    await page.getByRole("button", { name: /^Log in/ }).click();
    await page.waitForURL(/\/home|\/admin/);
    const items = apiJson("/api/v1/admin/items");
    await page.goto(`${WEB}/admin/items`);
    const r = await items;
    const d = await r.json();
    await page.waitForTimeout(800);
    const body = await text();
    ok("admin items list from API", r.status() === 200 && d.items.length > 0 && body.includes(d.items[0].text), `${d.items.length} items, first "${d.items[0].text}"`);
    await page.goto(`${WEB}/admin/exams`);
    await page.getByRole("button", { name: /New exam/ }).click();
    await page.getByPlaceholder("Title (English)").fill(`E2E Exam ${Date.now() % 100000}`);
    await page.getByPlaceholder("শিরোনাম (বাংলা)").fill("ই২ই পরীক্ষা");
    const ce = apiJson("/api/v1/admin/exams", "POST");
    await page.getByRole("button", { name: /Create draft/ }).click();
    const er = await ce;
    ok("admin create exam (POST /admin/exams)", er.status() === 201, `status ${er.status()}`);
    await page.waitForURL(/\/admin\/exams\/[^/]+$/);
    await page.goto(`${WEB}/admin/missions`);
    await page.getByRole("button", { name: /New mission/ }).click();
    await page.getByPlaceholder("Title (English)").fill(`E2E Mission ${Date.now() % 100000}`);
    await page.getByPlaceholder("শিরোনাম (বাংলা)").fill("ই২ই মিশন");
    const cm = apiJson("/api/v1/admin/missions", "POST");
    await page.getByRole("button", { name: /Create draft/ }).click();
    const mr = await cm;
    ok("admin create mission (POST /admin/missions)", mr.status() === 201, `status ${mr.status()}`);
    await page.waitForURL(/\/admin\/missions\/[^/]+$/);
    await page.locator("input.input.bn").first().waitFor({ timeout: 30000 });
    const vals = await page.locator("input").evaluateAll((els) => els.map((e) => e.value));
    ok("mission builder opens the new draft", vals.some((v) => v.startsWith("E2E Mission")), vals.slice(0, 3).join(" | "));
  });

  await browser.close();
  const failed = results.filter((r) => !r.pass);
  log(`\n${results.length - failed.length}/${results.length} checks passed`);
  const bad = net.filter((l) => / (4|5)\d\d /.test(l));
  log(`API calls seen: ${net.length}; non-2xx: ${bad.length}`);
  for (const b of bad) log("   ", b);
  process.exit(failed.length ? 1 : 0);
}

main().catch(async (e) => { log("FATAL", e); try { await browser?.close(); } catch {} process.exit(2); });
