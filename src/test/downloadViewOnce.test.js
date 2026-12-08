import assert from "node:assert/strict";
import fs from "node:fs";
import { Readable } from "node:stream";
import { afterEach, beforeEach, test } from "node:test";
import { TEMP_DIR } from "../config.js";
import { download } from "../utils/index.js";
import {
  __clearViewOnceCache,
  attachViewOncePending,
  rememberViewOnceMessage,
} from "../utils/viewOnceCache.js";

const chatJid = "download-view-once@g.us";
const messageId = "original-id";

function quoted(imageMessage) {
  return {
    key: { remoteJid: chatJid },
    message: {
      extendedTextMessage: {
        text: "/revelar",
        contextInfo: {
          stanzaId: messageId,
          participant: "user@lid",
          quotedMessage: { imageMessage },
        },
      },
    },
  };
}

function streamOf(bytes) {
  return Readable.from([Buffer.from(bytes)]);
}

beforeEach(() => {
  __clearViewOnceCache();
  fs.mkdirSync(TEMP_DIR, { recursive: true });
});

afterEach(() => {
  __clearViewOnceCache();
});

test("downloads the cached view-once file when the quote kept the mediaKey but lost the url", async () => {
  const media = {
    mediaKey: new Uint8Array(32),
    directPath: "/v/t62/cached",
  };
  rememberViewOnceMessage({
    chatJid,
    id: messageId,
    type: "imageMessage",
    content: media,
    messageKey: { remoteJid: chatJid, id: messageId },
  });

  let downloaded;
  const filePath = await download(
    quoted({ viewOnce: true, mediaKey: new Uint8Array(32) }),
    "view-once-cached",
    "image",
    "png",
    {
      updateMediaMessage: async () => {
        throw new Error("não precisava pedir a url de novo");
      },
      downloadContentFromMessage: async (content, type) => {
        downloaded = { content, type };
        return streamOf("img");
      },
    },
  );

  assert.equal(downloaded.content, media);
  assert.equal(downloaded.type, "image");
  assert.equal(fs.readFileSync(filePath, "utf8"), "img");
  fs.unlinkSync(filePath);
});

test("asks Baileys for the media url when the cached view-once has none", async () => {
  const media = { mediaKey: new Uint8Array(32), viewOnce: true };
  const messageKey = {
    remoteJid: chatJid,
    id: messageId,
    participant: "user@lid",
    fromMe: false,
  };
  rememberViewOnceMessage({
    chatJid,
    id: messageId,
    type: "imageMessage",
    content: media,
    messageKey,
  });

  const filePath = await download(
    quoted({ viewOnce: true }),
    "view-once-recovered",
    "image",
    "png",
    {
      updateMediaMessage: async (message) => {
        assert.equal(message.key, messageKey);
        message.message.imageMessage.directPath = "/v/t62/recovered";
        return message;
      },
      downloadContentFromMessage: async (content) => {
        assert.equal(content.directPath, "/v/t62/recovered");
        return streamOf("img");
      },
    },
  );

  assert.equal(fs.readFileSync(filePath, "utf8"), "img");
  fs.unlinkSync(filePath);
});

test("asks the phone to resend a view-once the server withheld from this device", async () => {
  const media = {
    mediaKey: new Uint8Array(32),
    directPath: "/v/t62/resent",
  };
  let askedFor;

  const filePath = await download(
    quoted({ viewOnce: true, mimetype: "image/jpeg" }),
    "view-once-resend",
    "image",
    "png",
    {
      requestPlaceholderResend: async (messageKey) => {
        askedFor = messageKey;
        rememberViewOnceMessage({
          chatJid,
          id: messageId,
          type: "imageMessage",
          content: media,
          messageKey,
        });
      },
      downloadContentFromMessage: async (content) => {
        assert.equal(content, media);
        return streamOf("img");
      },
    },
  );

  assert.equal(askedFor.id, messageId);
  assert.equal(askedFor.participant, "user@lid");
  assert.equal(fs.readFileSync(filePath, "utf8"), "img");
  fs.unlinkSync(filePath);
});

test("waits for the reupload started when the view-once arrived", async () => {
  const media = { mediaKey: new Uint8Array(32), viewOnce: true };
  let finish;
  const pending = new Promise((resolve) => {
    finish = resolve;
  });
  rememberViewOnceMessage({
    chatJid,
    id: messageId,
    type: "imageMessage",
    content: media,
  });
  attachViewOncePending({ chatJid, id: messageId, pending });

  let refreshed = false;
  const downloading = download(
    quoted({ viewOnce: true }),
    "view-once-pending",
    "image",
    "png",
    {
      updateMediaMessage: async () => {
        refreshed = true;
      },
      downloadContentFromMessage: async (content) => {
        assert.equal(content.directPath, "/v/t62/pending");
        return streamOf("img");
      },
    },
  );

  media.directPath = "/v/t62/pending";
  finish();
  const filePath = await downloading;

  assert.equal(refreshed, false);
  assert.equal(fs.readFileSync(filePath, "utf8"), "img");
  fs.unlinkSync(filePath);
});
