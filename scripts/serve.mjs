/* Servidor estático mínimo para testar localmente: node scripts/serve.mjs  (porta 8080 ou PORT). */
import { createServer, request as pedir } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const raizPublica = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
const api = new URL(process.env.API_URL || "http://localhost:3000");
createServer(async (req, res) => {
  if (req.url.startsWith("/api/")) {
    const p = pedir({ host: api.hostname, port: api.port, path: req.url, method: req.method, headers: req.headers }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    p.on("error", () => { res.writeHead(502, { "content-type": "application/json" }); res.end('{"mensagem":"Servidor de contas indisponível."}'); });
    return req.pipe(p);
  }
  let p;
  try { p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, ""); }
  catch { res.writeHead(400); return res.end("endereço inválido"); }
  p = normalize(p).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/") || p.endsWith("\\") || p === "." || p === "") p = join(p, "index.html");
  try { const b = await readFile(join(raizPublica, p)); res.writeHead(200, { "content-type": tipos[extname(p)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end("não encontrado"); }
}).listen(process.env.PORT || 8080, () => console.log("http://localhost:" + (process.env.PORT || 8080)));
