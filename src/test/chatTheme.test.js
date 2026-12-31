import assert from "node:assert/strict";
import { it } from "node:test";
import { generateWAMessageContent, proto } from "baileys";
import {
  resolveChatTheme,
  setGroupChatTheme,
} from "../services/chat-theme.js";

const groupJid = "123@g.us";

// Passa o conteúdo pelo gerador real da Baileys, só o upload é falso.
async function sendTheme(params) {
  const uploads = [];
  let setting;

  await setGroupChatTheme({
    socket: {
      async sendMessage(jid, content) {
        assert.equal(jid, groupJid);
        const message = await generateWAMessageContent(content, {
          jid,
          upload: async (_file, { mediaType }) => {
            uploads.push(mediaType);
            return { directPath: "/v/t62/abc" };
          },
        });
        assert.equal(
          message.protocolMessage.type,
          proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
        );
        setting = message.protocolMessage.chatThemeSetting;
      },
    },
    groupJid,
    ...params,
  });

  return { setting, uploads };
}

it("normaliza nomes de tema e recusa cor em hex", () => {
  assert.equal(resolveChatTheme("royal blue"), "Royal-Blue");
  assert.equal(resolveChatTheme("pink@tonal"), "Pink@Tonal");
  assert.equal(resolveChatTheme("sky-blue@minimal"), "Sky-Blue@Minimal");
  assert.equal(resolveChatTheme("ff0000"), null);
  assert.equal(resolveChatTheme("#80ff0000"), null);
  assert.equal(resolveChatTheme("Default@Tonal"), null);
  assert.equal(resolveChatTheme("tema inventado"), null);
});

it("envia só a cor com o papel de parede padrão", async () => {
  const { setting, uploads } = await sendTheme({ theme: "Red" });

  assert.equal(setting.colorSchemeId, "Red");
  assert.equal(setting.defaultWallpaper.isDoodleEnabled, true);
  assert.equal(setting.customImage, undefined);
  assert.deepEqual(uploads, []);
});

it("envia a imagem como papel de parede, com ou sem cor", async () => {
  const imageBuffer = Buffer.from("imagem");
  const both = await sendTheme({ theme: "Pink", imageBuffer });

  assert.equal(both.setting.colorSchemeId, "Pink");
  assert.equal(both.setting.customImage.directPath, "/v/t62/abc");
  assert.equal(both.setting.defaultWallpaper, undefined);
  assert.deepEqual(both.uploads, ["chat-wallpaper-image"]);

  const imageOnly = await sendTheme({ theme: null, imageBuffer });

  assert.equal(imageOnly.setting.colorSchemeId, undefined);
  assert.equal(imageOnly.setting.customImage.directPath, "/v/t62/abc");
});
