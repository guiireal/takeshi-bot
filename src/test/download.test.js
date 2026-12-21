import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { WarningError } from "../errors/index.js";
import { downloadBufferFromURL } from "../services/download.js";

let realFetch;

beforeEach(() => {
  realFetch = globalThis.fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

test("baixa a URL como Buffer e tenta de novo após uma falha temporária", async () => {
  let calls = 0;
  const fetchMock = mock.fn(async () => {
    calls++;

    if (calls === 1) {
      throw new Error("falha temporária");
    }

    return new Response("conteúdo", { status: 200 });
  });
  globalThis.fetch = fetchMock;

  const buffer = await downloadBufferFromURL("https://exemplo.invalid/arquivo", {
    retryDelayMs: 0,
  });

  assert.ok(Buffer.isBuffer(buffer));
  assert.equal(buffer.toString(), "conteúdo");
  assert.equal(calls, 2);
});

test("propaga erro HTTP como WarningError com a mensagem informada", async () => {
  const fetchMock = mock.fn(
    async () => new Response("não encontrado", { status: 404 }),
  );
  globalThis.fetch = fetchMock;

  await assert.rejects(
    downloadBufferFromURL("https://exemplo.invalid/arquivo", {
      attempts: 2,
      retryDelayMs: 0,
      errorMessage: "Não consegui baixar o GIF gerado pela Spider X API",
    }),
    (error) =>
      error instanceof WarningError &&
      error.message ===
        "Não consegui baixar o GIF gerado pela Spider X API: HTTP 404",
  );
  assert.equal(fetchMock.mock.callCount(), 2);
});
