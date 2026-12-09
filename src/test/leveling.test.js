import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { handleLeveling } from "../middlewares/levelingHandler.js";
import {
  addMessageXp,
  getLevelFromXp,
  getLevelingRank,
  getMemberXp,
  setLevelingEnabled,
} from "../utils/database.js";

const file = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)), "..", "..", "database", "leveling.json",
);
let backup;
before(() => { backup = fs.existsSync(file) ? fs.readFileSync(file) : undefined; });
after(() => (backup === undefined ? fs.rmSync(file, { force: true }) : fs.writeFileSync(file, backup)));

test("nível cresce 50% a cada patamar", () => {
  assert.deepEqual(getLevelFromXp(99), { level: 0, currentXp: 99, neededXp: 100 });
  assert.deepEqual(getLevelFromXp(100), { level: 1, currentXp: 0, neededXp: 150 });
  assert.deepEqual(getLevelFromXp(250), { level: 2, currentXp: 0, neededXp: 225 });
});

test("XP só conta com níveis ligados e guarda o nome", () => {
  const group = "leveling-test@g.us";
  assert.equal(addMessageXp(group, "a@lid", "Ana"), null);
  setLevelingEnabled(group, true);
  addMessageXp(group, "a@lid", "Ana");
  addMessageXp(group, "b@lid", "Bia");
  addMessageXp(group, "b@lid", "Bia");
  assert.equal(getMemberXp(group, "b@lid"), 2);
  assert.deepEqual(getLevelingRank(group).map(({ name, xp }) => [name, xp]), [["Bia", 2], ["Ana", 1]]);
});

test("ignora flood e avisa ao subir de nível", async () => {
  const group = "leveling-up@g.us";
  setLevelingEnabled(group, true);
  for (let i = 0; i < 99; i++) addMessageXp(group, "c@lid", "Cris");
  const sent = [];
  const commonFunctions = {
    isGroup: true, remoteJid: group, userLid: "c@lid",
    sendText: async (...args) => sent.push(args),
  };
  const webMessage = { key: { remoteJid: group }, pushName: "Cris" };

  await handleLeveling({ webMessage, commonFunctions });
  await handleLeveling({ webMessage, commonFunctions });

  assert.equal(getMemberXp(group, "c@lid"), 100);
  assert.deepEqual(sent, [["🎉 @c subiu para o nível 1!", ["c@lid"]]]);
});
