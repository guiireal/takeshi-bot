import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const commandsDir = fileURLToPath(new URL("../commands", import.meta.url));
const files = readdirSync(commandsDir, { recursive: true })
  // Igual ao readCommandImports: só as subpastas (owner/admin/member), o exemplo da raiz não é carregado.
  .filter((file) => file.endsWith(".js") && file.includes(path.sep))
  .map((file) => path.join(commandsDir, file));

// Um import quebrado só aparece quando o bot carrega o comando; aqui ele falha no teste.
for (const file of files) {
  test(`importa ${path.relative(commandsDir, file)}`, async () => {
    const { default: command } = await import(pathToFileURL(file).href);
    assert.ok(command === undefined || typeof command === "object");
  });
}
