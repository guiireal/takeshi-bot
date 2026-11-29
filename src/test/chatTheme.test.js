import assert from "node:assert/strict";
import crypto from "node:crypto";
import { it } from "node:test";
import { proto } from "zapo-js";
import {
  buildChatThemeMessage,
  encryptWallpaper,
  resolveChatTheme,
  setGroupChatTheme,
} from "../services/chat-theme.js";

it("normaliza nomes de tema e aceita hex/ARGB", () => {
  assert.equal(resolveChatTheme("royal blue"), "Royal-Blue");
  assert.equal(resolveChatTheme("pink@tonal"), "Pink@Tonal");
  assert.equal(resolveChatTheme("sky-blue@minimal"), "Sky-Blue@Minimal");
  assert.equal(resolveChatTheme("ff0000"), "#FF0000");
  assert.equal(resolveChatTheme("#80ff0000"), "#80FF0000");
  assert.equal(resolveChatTheme("Default@Tonal"), null);
  assert.equal(resolveChatTheme("tema inventado"), null);
});

it("cifra o papel de parede com a chave Chat Wallpaper e MAC válido", () => {
  const image = crypto.randomBytes(1234);
  const { body, mediaKey, fileSha256, fileEncSha256 } = encryptWallpaper(image);
  const keys = Buffer.from(
    crypto.hkdfSync("sha256", mediaKey, Buffer.alloc(0), "WhatsApp Chat Wallpaper Keys", 80),
  );
  const ciphertext = body.subarray(0, -10);
  const mac = crypto.createHmac("sha256", keys.subarray(48)).update(keys.subarray(0, 16)).update(ciphertext).digest();
  const decipher = crypto.createDecipheriv("aes-256-cbc", keys.subarray(16, 48), keys.subarray(0, 16));

  assert.deepEqual(body.subarray(-10), mac.subarray(0, 10));
  assert.deepEqual(Buffer.concat([decipher.update(ciphertext), decipher.final()]), image);
  assert.deepEqual(fileSha256, crypto.createHash("sha256").update(image).digest());
  assert.deepEqual(fileEncSha256, crypto.createHash("sha256").update(body).digest());
});

it("gera os mesmos campos protobuf da implementação original", () => {
  const bytes = Buffer.from(proto.Message.encode(buildChatThemeMessage({ theme: "Red" })).finish());
  // 12 → protocolMessage, 2 = 34 (CHAT_THEME_SETTING), 30 → chatThemeSetting { 1 ts, 3 tema, 10 { 1: 1 } }
  const decoded = proto.Message.decode(bytes).protocolMessage;
  assert.equal(bytes[0], (12 << 3) | 2);
  assert.equal(decoded.type, 34);
  assert.equal(decoded.chatThemeSetting.colorSchemeId, "Red");
  assert.equal(decoded.chatThemeSetting.defaultWallpaper.isDoodleEnabled, true);
  assert.ok(bytes.includes(Buffer.from([0x1a, 0x03, ...Buffer.from("Red")])));
  assert.ok(bytes.includes(Buffer.from([0x52, 0x02, 0x08, 0x01])));
});

it("faz upload da imagem e publica no grupo como chat_theme", async () => {
  const calls = {};
  const client = {
    lowlevel: {
      query: async (node) => {
        calls.iq = node;
        return {
          tag: "iq",
          attrs: { type: "result" },
          content: [{
            tag: "media_conn",
            attrs: { auth: "a/b", ttl: "300" },
            content: [{ tag: "host", attrs: { hostname: "mmg.whatsapp.net" } }],
          }],
        };
      },
    },
    mediaTransfer: {
      uploadStream: async (request) => {
        calls.upload = request;
        return { status: 200 };
      },
      readResponseBytes: async () => Buffer.from(JSON.stringify({ direct_path: "/v/t62/abc" })),
    },
    deps: {
      messageDispatch: {
        withResolvedMessageId: async (options) => ({ ...options, id: "3EB0TEST" }),
        publishGroupSenderKeyMessage: async (groupJid, envelope) => {
          calls.publish = { groupJid, envelope };
          return { id: "3EB0TEST" };
        },
      },
    },
  };

  await setGroupChatTheme({ client, groupJid: "123@g.us", theme: "Pink", imageBuffer: Buffer.from("imagem") });

  assert.equal(calls.iq.attrs.xmlns, "w:m");
  assert.match(calls.upload.url, /^https:\/\/mmg\.whatsapp\.net\/mms\/chat-wallpaper-image\/[\w-]+\?auth=a%2Fb&token=/);
  const { groupJid, envelope } = calls.publish;
  assert.equal(groupJid, "123@g.us");
  assert.equal(envelope.type, "media");
  assert.equal(envelope.mediatype, "chat_theme");
  assert.equal(envelope.decryptFail, "hide");
  assert.equal(envelope.sendOptions.id, "3EB0TEST");
  const setting = envelope.message.protocolMessage.chatThemeSetting;
  assert.equal(setting.colorSchemeId, "Pink");
  assert.equal(setting.customImage.directPath, "/v/t62/abc");
  assert.equal(setting.defaultWallpaper, undefined);
  const padded = Buffer.from(envelope.plaintext);
  const unpadded = padded.subarray(0, padded.length - padded[padded.length - 1]);
  assert.equal(proto.Message.decode(unpadded).protocolMessage.chatThemeSetting.customImage.directPath, "/v/t62/abc");
});
