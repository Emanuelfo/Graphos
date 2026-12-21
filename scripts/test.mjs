import { spawnSync } from "node:child_process";
import { readdir } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const diretorioTestes = join(raiz, "tests");
const arquivos = (await readdir(diretorioTestes))
  .filter((arquivo) => arquivo.endsWith(".test.mjs"))
  .sort()
  .map((arquivo) => join(diretorioTestes, arquivo));
const resultado = spawnSync(process.execPath, ["--test", ...arquivos], {
  cwd: join(raiz, "public"),
  stdio: "inherit",
});

if (resultado.error) throw resultado.error;
process.exitCode = resultado.status ?? 1;
