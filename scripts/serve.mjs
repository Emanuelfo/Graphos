/* Servidor estático mínimo para testar localmente: node scripts/serve.mjs  (porta 8080 ou PORT). */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
const tipos = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };
const raizPublica = join(dirname(fileURLToPath(import.meta.url)), "..", "public");
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "");
  p = normalize(p).replace(/^(\.\.[/\\])+/, "");
  if (p.endsWith("/") || p.endsWith("\\") || p === "." || p === "") p = join(p, "index.html");
  try { const b = await readFile(join(raizPublica, p)); res.writeHead(200, { "content-type": tipos[extname(p)] || "application/octet-stream" }); res.end(b); }
  catch { res.writeHead(404); res.end("não encontrado"); }
}).listen(process.env.PORT || 8080, () => console.log("http://localhost:" + (process.env.PORT || 8080)));
