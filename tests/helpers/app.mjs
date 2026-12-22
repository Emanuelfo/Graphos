/* Ambiente de teste das atividades: abre uma página do projeto em jsdom, roda os scripts na ordem em que o HTML os lista
   e oferece gestos de jogador (tocar numa casa, preencher, clicar). Limitações: sem layout/CSS reais e sem rolagem. */
import { readFile } from "node:fs/promises";

let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = await import("jsdom")); } catch { JSDOM = null; }
export const temJsdom = !!JSDOM;
export const skip = JSDOM ? false : "jsdom não instalado (npm install)";

/* Ids das 54 fases em ordem, lidos dos dados reais */
const vm = await import("node:vm");
const ctxDados = vm.createContext({ console }); ctxDados.globalThis = ctxDados;
vm.runInContext(await readFile("js/dados/jornada.js", "utf8"), ctxDados);
export const FASES = ctxDados.GraphosJornadaDados.PHASES.map((p) => ({ id: p.id, page: p.page, needs: [...p.needs], xp: p.xp }));
export const IDS = FASES.map((f) => f.id);
export const upTo = (id) => IDS.slice(0, IDS.indexOf(id));

export const seedV3 = (ids) => JSON.stringify({ v: 3, prog: {}, done: Object.fromEntries(ids.map((k) => [k, { at: 1, legacy: false }])), bonus: {}, keep: {}, ach: {}, reviews: {}, legacy: false, mig: false });
export const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/* abrir("paginas/fases/explorar.html?fase=3.1", { done: upTo("3.1") }) */
export async function abrir(caminho, { done = [], raw = null, storage = null } = {}) {
  const [arquivo, busca = ""] = caminho.split("?");
  const html = await readFile(arquivo, "utf8");
  const base = arquivo.split("/").slice(0, -1).join("/");
  const scripts = [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map((m) => ((base ? base + "/" : "") + m[1]).split("/").reduce((a, s) => (s === ".." ? (a.pop(), a) : (a.push(s), a)), []).join("/"));
  const errors = [], navegou = [];
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => { if (/navigation/i.test(e.message)) navegou.push(e.message); else errors.push(e.message); });
  vc.on("error", (e) => errors.push(String(e)));
  const dom = new JSDOM(html, { url: "http://localhost/" + arquivo + (busca ? "?" + busca : ""), runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  w.addEventListener("error", (e) => errors.push(String(e.message || e.error)));
  const P = w.Element.prototype;
  P.scrollIntoView = () => {}; P.setPointerCapture = () => {}; P.releasePointerCapture = () => {};
  w.SVGElement.prototype.getScreenCTM = () => ({ inverse: () => ({}) });
  w.SVGSVGElement.prototype.createSVGPoint = () => ({ x: 0, y: 0, matrixTransform() { return { x: this.x, y: this.y }; } });
  w.sessionStorage.setItem("graphos_modo_local", "1");
  w.fetch = async () => ({ ok: false, status: 401, text: async () => '{"mensagem":"Sessão não encontrada."}' });
  if (raw) w.localStorage.setItem("graphos.jornada", raw);
  else if (done.length) w.localStorage.setItem("graphos.jornada", seedV3(done));
  if (storage) Object.entries(storage).forEach(([k, v]) => w.localStorage.setItem(k, v));
  for (const s of scripts) {
    try { w.eval(await readFile(s, "utf8")); } catch (e) { errors.push(`${s}: ${String(e.message).split("\n")[0]}`); break; }
  }
  w.document.dispatchEvent(new w.Event("DOMContentLoaded"));
  const d = w.document;
  const q = (sel) => d.querySelector(sel);
  const ev = (el, tipo, init = {}) => { const e = new w.MouseEvent(tipo, { bubbles: true, cancelable: true, clientX: 0, clientY: 0, ...init }); Object.defineProperty(e, "pointerId", { value: 1 }); el.dispatchEvent(e); };
  const p = {
    w, d, errors, navegou, q,
    texto: (sel) => (q(sel)?.textContent || "").replace(/\s+/g, " ").trim(),
    existe: (sel) => !!q(sel),
    contar: (sel) => d.querySelectorAll(sel).length,
    /* toque de jogador: ponteiro + clique, como num navegador real */
    toque(el) { if (!el) throw new Error("elemento inexistente para tocar"); ev(el, "pointerdown"); ev(el, "pointerup"); ev(el, "click"); },
    click(sel) { const el = typeof sel === "string" ? q(sel) : sel; if (!el) throw new Error("não achei " + sel); if (el.disabled) return false; el.click(); return true; },
    tap(id, sel = "svg.v") { const el = q(`${sel} g.cell[data-id="${id}"]`) || q(`${sel} [data-id="${id}"]`); this.toque(el); },
    fill(sel, v) { const el = q(sel); if (!el) throw new Error("não achei " + sel); el.value = String(v); el.dispatchEvent(new w.Event("input", { bubbles: true })); el.dispatchEvent(new w.Event("change", { bubbles: true })); },
    state: () => JSON.parse(w.localStorage.getItem("graphos.jornada") || "null"),
    get cta() { return q("#sv-cta"); },
    get ctaTexto() { return (q("#sv-cta")?.textContent || "").trim(); },
    get ctaLivre() { const c = q("#sv-cta"); return !!c && !c.disabled; },
    fb: () => (q("#fb")?.textContent || "").replace(/\s+/g, " ").trim(),
    espera,
    async fim() { w.close(); },
  };
  return p;
}
