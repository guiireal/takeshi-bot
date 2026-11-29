import assert from "node:assert/strict";
import { it, mock } from "node:test";

let data;
mock.module("../config.js", {
  namedExports: { PREFIX: "/", SPIDER_API_BASE_URL: "https://spider.invalid/api" },
});
mock.module("../utils/database.js", {
  namedExports: { getSpiderApiToken: () => "test-token" },
});
mock.module("axios", {
  defaultExport: { get: async () => ({ data }) },
});

const { default: saldo } = await import("../commands/admin/saldo.js");

async function reply() {
  let text;
  await saldo.handle({ sendSuccessReply: async (value) => { text = value; } });
  return text;
}

it("mostra os campos de créditos", async () => {
  data = { success: true, plan: "Gold", end_date: "2027-01-23", total_credits: 4000, credits_used: 1500, credits_left: 2500, requests_left: 1 };
  const text = await reply();
  assert.match(text, /1\.500\/4\.000 créditos/);
  assert.match(text, /Créditos restantes:\* 2\.500/);
  assert.match(text, /23\/01\/2027/);
});

it("usa os campos requests_* quando a API ainda não envia créditos", async () => {
  data = { success: true, plan: "Lite", end_date: "2026-12-01", total_requests: 700, requests_used: 100, requests_left: 600 };
  const text = await reply();
  assert.match(text, /100\/700 créditos/);
  assert.match(text, /Créditos restantes:\* 600/);
});
