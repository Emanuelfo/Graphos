import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { CHAVES } from "../../src/services/estadoService.js";

test("cliente e API sincronizam as mesmas chaves", async () => {
  const fonte = await readFile(new URL("../../public/js/nucleo/conta.js", import.meta.url), "utf8");
  const lista = fonte.match(/var CHAVES = \[([^\]]*)\]/)[1];
  assert.deepEqual([...lista.matchAll(/"([^"]+)"/g)].map((m) => m[1]).sort(), [...CHAVES].sort());
});
