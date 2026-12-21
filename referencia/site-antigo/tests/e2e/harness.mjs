/* Infraestrutura dos testes de navegador (E2E).
   - Sobe scripts/serve.mjs numa porta livre e o derruba ao final.
   - Usa o Playwright do projeto ou o instalado globalmente; sem ele, os testes são
     marcados como "skip" (a limitação fica documentada em docs/testes.md).
   - Cada teste abre um contexto NOVO: o localStorage nasce vazio e o progresso do
     estudante real nunca é lido nem alterado. */
import { spawn, execSync } from "node:child_process";
import { createRequire } from "node:module";
import net from "node:net";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const require = createRequire(import.meta.url);

function loadPlaywright() {
  for (const p of [() => require("playwright"), () => require(resolve(execSync("npm root -g").toString().trim(), "playwright"))]) {
    try { return p(); } catch {}
  }
  return null;
}
export const pw = loadPlaywright();
export const IDS = ["1.1", "1.2", "1.3", "1.4", "1.5", "2.1", "2.2", "2.3", "2.4", "2.5", "3.1", "3.2", "3.3", "3.4", "3.5", "4.1", "4.2", "4.3", "4.4", "4.5", "4.6", "4.7", "4.8", "4.9", "5.1", "5.2", "5.3", "5.4", "5.5", "5.6", "5.7", "6.1", "6.2", "6.3", "6.4", "6.5", "6.6", "6.7", "6.8", "7.1", "7.2", "7.3", "7.4", "7.5", "7.6", "7.7", "7.8", "8.1", "8.2", "8.3", "8.4", "8.5", "8.6", "8.7"];

const freePort = () => new Promise((ok) => { const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => ok(port)); }); });

export async function startApp() {
  if (!pw) return null;
  let browser;
  try { browser = await pw.chromium.launch(); } catch { return null; }
  const port = await freePort();
  const srv = spawn(process.execPath, ["scripts/serve.mjs"], { cwd: root, env: { ...process.env, PORT: String(port) }, stdio: "ignore" });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/index.html`)).ok) break; } catch {} await new Promise((r) => setTimeout(r, 100)); }
  const base = `http://127.0.0.1:${port}`;
  return {
    base, browser,
    /* Abre uma página com as fases `done` já concluídas (lista de ids) ou sem progresso. */
    async open(url, { done = [], width = 1280, height = 860, init = null, block = [], raw = null } = {}) {
      const ctx = await browser.newContext({ viewport: { width, height }, isMobile: width <= 480, hasTouch: width <= 480 });
      const seed = JSON.stringify({ v: 3, prog: {}, keep: {}, done: Object.fromEntries(done.map((k) => [k, { at: 1, legacy: false }])), bonus: {}, ach: {}, reviews: {}, legacy: {} });
      if (done.length) await ctx.addInitScript((s) => { try { if (!localStorage.getItem("graphos.jornada")) localStorage.setItem("graphos.jornada", s); } catch {} }, seed);
      /* `raw`: texto exato a gravar em graphos.jornada (ex.: progresso no formato antigo, v1). */
      if (raw) await ctx.addInitScript((r) => { try { if (!localStorage.getItem("graphos.jornada")) localStorage.setItem("graphos.jornada", r); } catch {} }, raw);
      if (init) await ctx.addInitScript(init);                     // ex.: simular armazenamento indisponível
      for (const padrao of block) await ctx.route(padrao, (r) => r.abort());   // ex.: recurso que falha ao carregar
      const page = await ctx.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(String(e)));
      await page.goto(`${base}/${url}`);
      await page.waitForTimeout(500);
      page.errors = errors;
      page.state = () => page.evaluate(() => JSON.parse(localStorage.getItem("graphos.jornada") || "null"));
      page.cta = page.locator("#sv-cta");
      /* Toca numa casa do tabuleiro pelo id (A1, B3...), no centro do próprio elemento. */
      page.tapCell = async (label, sel = "svg.v") => {
        /* Clique de ponteiro no centro da casa: vale também para casas removidas (que o
           Playwright considera não "acionáveis"), como o toque do estudante. */
        const cell = page.locator(`${sel} g.cell[data-id="${label}"]`).first();
        let bx = (await cell.count()) ? await cell.boundingBox() : null;
        if (!bx) bx = await page.locator(`${sel} text:text-is('${label}')`).first().boundingBox();
        await page.mouse.click(bx.x + bx.width / 2, bx.y + bx.height / 2);
        await page.waitForTimeout(110);
      };
      return page;
    },
    async close() { await browser.close(); srv.kill(); },
  };
}
export const upTo = (id) => IDS.slice(0, IDS.indexOf(id));   // fases anteriores a `id`
