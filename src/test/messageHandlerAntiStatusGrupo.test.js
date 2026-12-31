import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, describe, it } from "node:test";
import { messageHandler } from "../middlewares/messageHandler.js";
import { onMessage } from "../middlewares/onMessage.js";
import {
  groupRestrictionsPath,
  useGroupRestrictionsCleanup,
} from "./helpers/groupRestrictions.js";
import * as database from "../utils/database.js";

const remoteJid = "anti-status-handler-test@g.us";
const userLid = "123456789@lid";

function createWebMessage(message) {
  return {
    key: { remoteJid, fromMe: false, id: "message-id", participant: userLid },
    message,
  };
}

function createSocket(calls, { failOnDelete = false } = {}) {
  return {
    groupMetadata: async () => ({
      owner: "owner@lid",
      participants: [{ id: userLid, admin: null }],
    }),
    groupParticipantsUpdate: async (...args) => {
      calls.push(["groupParticipantsUpdate", ...args]);
    },
    sendMessage: async (...args) => {
      calls.push(["sendMessage", ...args]);
      if (failOnDelete) {
        throw new Error("falha simulada");
      }
    },
  };
}

describe("messageHandler anti-status-grupo", () => {
  useGroupRestrictionsCleanup(() => {
    database.updateIsActiveGroupRestriction(
      remoteJid,
      "anti-status-grupo",
      true,
    );
  });

  const ban = ["groupParticipantsUpdate", remoteJid, [userLid], "remove"];

  it("should delete a group status for everyone before removing the sender", async () => {
    const calls = [];
    const webMessage = createWebMessage({
      groupStatusMessageV2: { message: { conversation: "status" } },
    });

    await messageHandler(createSocket(calls), webMessage);

    assert.deepStrictEqual(calls, [
      [
        "sendMessage",
        remoteJid,
        { delete: webMessage.key },
        { groupStatus: true },
      ],
      ban,
    ]);
  });

  it("should delete a group status mention as a regular message", async () => {
    const calls = [];
    const webMessage = createWebMessage({
      groupStatusMentionMessage: { message: { conversation: "status" } },
    });

    await messageHandler(createSocket(calls), webMessage);

    assert.deepStrictEqual(calls, [
      [
        "sendMessage",
        remoteJid,
        { delete: webMessage.key },
        { groupStatus: false },
      ],
      ban,
    ]);
  });

  it("should still remove the sender when the delete fails", async () => {
    const calls = [];
    const webMessage = createWebMessage({
      groupStatusMessageV2: { message: { conversation: "status" } },
    });

    await messageHandler(createSocket(calls, { failOnDelete: true }), webMessage);

    assert.strictEqual(calls.length, 2);
    assert.deepStrictEqual(calls[1], ban);
  });
});

describe("onMessage muted member", () => {
  const mutedPath = path.join(path.dirname(groupRestrictionsPath), "muted.json");
  let backup;

  beforeEach(() => {
    backup = fs.existsSync(mutedPath) ? fs.readFileSync(mutedPath) : null;
    database.muteMember(remoteJid, userLid);
  });

  afterEach(() => {
    if (backup === null) {
      fs.rmSync(mutedPath, { force: true });
    } else {
      fs.writeFileSync(mutedPath, backup);
    }
  });

  for (const [name, message, groupStatus] of [
    ["group status", { groupStatusMessageV2: { message: {} } }, true],
    ["regular message", { conversation: "oi" }, false],
  ]) {
    it(`should delete a ${name} with groupStatus ${groupStatus}`, async () => {
      const calls = [];
      const event = {
        ...createWebMessage(message),
        messageTimestamp: Math.floor(Date.now() / 1000),
      };

      await onMessage({ socket: createSocket(calls), event });

      assert.deepStrictEqual(calls, [
        ["sendMessage", remoteJid, { delete: event.key }, { groupStatus }],
      ]);
    });
  }
});
