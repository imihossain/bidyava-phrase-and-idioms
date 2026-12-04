// Mobile (Expo web on :8081) e2e against the real API on :4000 with the bearer token.
// Asserts on DOM text + network responses only.
import { chromium } from "playwright-core";

const APP = "http://localhost:8081";
const results = [];
const net = [];
let page, browser;
const log = (...a) => console.log(...a);
function ok(name, cond, detail = "") {
  results.push({ name, pass: !!cond });
  log(`${cond ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!cond) throw new Error(`step failed: ${name}`);
}
async function step(name, fn) {
  try { await fn(); } catch (e) {
    if (!results.find((r) => r.name === name && !r.pass)) results.push({ name, pass: false });
    log(`FAIL  ${name} — ${String(e.message).slice(0, 300)}`);
    try { log("   url:", page.url()); log("   body:", (await page.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 500)); } catch {}
  }
}
const resp = (part, method = "GET") => { const p = page.waitForResponse((r) => r.url().includes(part) && r.request().method() === method, { timeout: 60000 }); p.catch(() => {}); return p; };
const text = async () => (await page.locator("body").innerText()).replace(/\s+/g, " ");
const tap = (re) => page.getByText(re).last().click();

async function main() {
  browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  // headless Chrome has navigator.share but no OS sheet (the promise never settles): emulate the user completing the system share
  await ctx.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d); }; });
  page = await ctx.newPage();
  page.on("request", (r) => { if (r.url().startsWith("http://localhost:4000/api/")) net.push({ m: r.method(), u: r.url(), auth: r.headers()["authorization"] ?? "" }); });
  page.on("pageerror", (e) => log("   [pageerror]", e.message.slice(0, 200)));

  let token = "";
  await step("log in as demo (bearer)", async () => {
    await page.goto(`${APP}/log-in`, { timeout: 120000 });
    await page.getByPlaceholder("name@gmail.com").waitFor({ timeout: 120000 });
    await page.getByPlaceholder("name@gmail.com").fill("demo@phraseidioms.app");
    await page.getByPlaceholder(/Password|পাসওয়ার্ড/).fill("demo12345");
    const si = resp("/api/auth/sign-in/email", "POST");
    await tap(/^(Log in|লগ ইন)$/);
    const r = await si;
    const h = await r.allHeaders();
    token = h["set-auth-token"] ?? "";
    ok("POST /api/auth/sign-in/email 200 + set-auth-token exposed to the app (CORS)", r.status() === 200 && token.length > 20, `token ${token.length} chars`);
    await page.waitForURL(/\/home|\/welcome/, { timeout: 60000 });
    const stored = await page.evaluate(() => localStorage.getItem("pi.token"));
    ok("token stored (web build: localStorage fallback for SecureStore)", stored === token);
  });

  await step("home on real data", async () => {
    const home = await resp("/api/v1/home");
    const h = await home.json();
    await page.getByText(h.user.firstName).first().waitFor({ timeout: 30000 });
    const body = await text();
    const call = net.find((x) => x.u.includes("/api/v1/home"));
    ok("GET /api/v1/home with Authorization: Bearer", home.status() === 200 && call?.auth === `Bearer ${token}`, `firstName=${h.user.firstName}`);
    ok("home DOM shows real name + streak", body.includes(h.user.firstName) && body.includes(String(h.streak.current).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d])) || body.includes(String(h.streak.current)), `streak ${h.streak.current}`);
  });

  await step("practice: answer a question", async () => {
    const before = await (await page.request.get("http://localhost:4000/api/v1/me", { headers: { authorization: `Bearer ${token}` } })).json();
    const started = resp("/api/v1/practice/sessions", "POST");
    await page.goto(`${APP}/practice/session?mode=QUIZ&level=EASY&count=3`);
    const s = await (await started).json();
    const q = s.questions[0];
    ok("POST /practice/sessions (QUIZ, EASY)", !!s.sessionId && s.questions.length > 0, `${s.questions.length} questions, first ${q.type}: "${q.prompt.slice(0, 40)}"`);
    await page.getByText(q.prompt.split("_____")[0].trim().slice(0, 20) || q.instructionBn).first().waitFor({ timeout: 30000 });
    let picked = null;
    if (q.type === "MATCH" && q.match) {
      for (let i = 0; i < q.match.left.length; i++) {
        await page.getByText(q.match.left[i].text, { exact: true }).last().click();
        await page.getByText(q.match.right[i].text, { exact: true }).last().click();
      }
      picked = `${q.match.left.length} pairs`;
    } else if (q.options.length) {
      for (const o of q.options) {
        const el = page.getByText(o.text, { exact: true }).last();
        if (await el.isVisible().catch(() => false)) { await el.click(); picked = o.text; break; }
      }
    }
    const ans = resp("/answers", "POST");
    await tap(/^(Check|চেক করো)$/);
    const a = await ans;
    const r = await a.json();
    ok("POST /practice/sessions/:id/answers 200", a.status() === 200, `picked "${picked}" → ${r.isCorrect ? "correct" : "wrong"}, +${r.xpEarned} XP`);
    await page.getByText(/^(Continue|Got it|চালিয়ে যাও|বুঝেছি)$/).last().waitFor({ timeout: 15000 });
    ok("feedback shown in the app", true, (await text()).match(/(Continue|Got it|চালিয়ে যাও|বুঝেছি)/)?.[0]);
    const after = await (await page.request.get("http://localhost:4000/api/v1/me", { headers: { authorization: `Bearer ${token}` } })).json();
    ok("answer counted on the server", r.session.answered === 1 && r.goal.answered >= 1 && after.xp.xp === before.xp.xp + r.xpEarned, `session ${r.session.answered}/${r.session.total}, goal ${r.goal.answered}/${r.goal.target}, xp ${before.xp.xp} -> ${after.xp.xp}`);
  });

  await step("certificate share sheet", async () => {
    const certs = await (await page.request.get("http://localhost:4000/api/v1/certificates", { headers: { authorization: `Bearer ${token}` } })).json();
    const c = certs.items.find((x) => x.code === "PI-NPYM-58");
    const g = resp(`/api/v1/certificates/${c.id}`);
    const links = resp("/share-links"); links.catch(() => {});
    await page.goto(`${APP}/certificate/${c.id}`);
    ok("GET /certificates/:id", (await g).status() === 200);
    await page.getByText(/^(Share|শেয়ার করো)$/).last().waitFor({ timeout: 30000 });
    await tap(/^(Share|শেয়ার করো)$/);
    const l = await (await links).json();
    await page.getByLabel("caption").waitFor({ timeout: 15000 });
    const caption = await page.getByLabel("caption").inputValue();
    ok("share sheet caption = API caption", caption.slice(0, 40) === l.caption.slice(0, 40), caption.slice(0, 70).replace(/\n/g, " "));
    const body = await text();
    ok("share sheet shows LinkedIn / Facebook / Copy link", body.includes("LinkedIn") && body.includes("Facebook") && /(Copy link|লিংক কপি)/.test(body));
    const logged = resp("/shares", "POST");
    await page.getByText(/^LinkedIn$/).last().click();
    const lr = await logged;
    const shared = await page.evaluate(() => window.__shared);
    ok("LinkedIn tap → system share sheet with the caption + link, share logged (POST /shares 201)", lr.status() === 201 && shared[0]?.text?.slice(0, 30) === caption.slice(0, 30) && shared[0]?.url === l.url, `${JSON.stringify(shared[0] ?? {}).slice(0, 90)}`);
    await page.waitForURL(/\/certificate\/shared\//, { timeout: 15000 });
    ok("“Shared” screen after LinkedIn", true, page.url().replace(APP, ""));
  });

  await browser.close();
  const failed = results.filter((r) => !r.pass);
  const noBearer = net.filter((x) => x.u.includes("/api/v1/") && !x.auth.startsWith("Bearer "));
  log(`\n${results.length - failed.length}/${results.length} checks passed; ${net.length} API requests, ${noBearer.length} /api/v1 without bearer`);
  process.exit(failed.length ? 1 : 0);
}
main().catch(async (e) => { log("FATAL", e); try { await browser?.close(); } catch {} process.exit(2); });
