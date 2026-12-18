import assert from "node:assert";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { describe, it } from "node:test";
import { generateWAMessageContent, proto } from "baileys";
import { TEMP_DIR } from "../config.js";
import { createSocketAdapter } from "../services/wa.js";
import { loadCommonFunctions } from "../utils/loadCommonFunctions.js";

const runFile = promisify(execFile);

function createClientSpy() {
  const calls = [];
  const client = {
    message: {
      async send(...args) {
        calls.push(args);
        return { id: "message-id", ack: 1 };
      },
    },
  };

  return { client, calls };
}

describe("WhatsApp compatibility adapter", () => {
  it("envia a mensagem-pai e associa as cinco imagens do álbum", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const jid = "123@g.us";
    const image = Buffer.from("sample");
    const { sendAlbumFromBuffer } = loadCommonFunctions({
      socket,
      webMessage: {
        key: { remoteJid: jid },
        message: { conversation: "/pin gatos" },
      },
    });
    await sendAlbumFromBuffer(Array(5).fill(image), "Resultados do Pinterest");

    assert.strictEqual(calls.length, 6);
    assert.deepStrictEqual(calls[0][1], { album: { expectedImageCount: 5 } });
    // A mensagem-pai precisa passar pela Baileys; um formato que ela recusa fazia o álbum sair solto.
    const parent = await generateWAMessageContent(calls[0][1], { jid });
    assert.strictEqual(parent.albumMessage.expectedImageCount, 5);
    assert.equal(calls[0][2]?.additionalAttributes, undefined);
    for (const [index, [destination, content]] of calls.slice(1).entries()) {
      assert.strictEqual(destination, jid);
      assert.strictEqual(content.image, image);
      assert.strictEqual(
        content.caption.endsWith("Resultados do Pinterest"),
        index === 0,
      );
      assert.deepStrictEqual(content.association, {
        type: "MEDIA_ALBUM",
        parent: { remoteJid: jid, fromMe: true, id: "message-id" },
      });
    }
  });

  it("preserves the audio sticker wrapper and nested voice note on the wire", async () => {
    const { client, calls } = createClientSpy();
    const uploads = [];
    client.message.upload = async (source, options) => {
      uploads.push([source, options]);
      return { mimetype: options.mimetype };
    };
    const socket = createSocketAdapter(client);
    const jid = "5511999999999@s.whatsapp.net";
    const sample = Buffer.from("OggS");
    const result = await socket.sendAudioSticker(jid, "sticker.webp", sample);

    assert.deepStrictEqual(uploads, [
      [sample, { type: "ptt", mimetype: "audio/ogg; codecs=opus" }],
      ["sticker.webp", { type: "sticker", mimetype: "image/webp" }],
    ]);
    assert.strictEqual(result.key.id, "message-id");
    assert.strictEqual(calls.length, 1);

    const { Message } = proto;
    const bytes = Buffer.from(Message.encode(calls[0][1]).finish());
    const decoded = Message.decode(bytes);
    // Campo 134 (tag b2 08) com a figurinha e o áudio no campo 26 (tag d2 01).
    assert.ok(bytes.includes(Buffer.from([0xb2, 0x08])));
    assert.ok(bytes.includes(Buffer.from([0xd2, 0x01])));
    // iOS/Web: áudio da figurinha (ptt: false), hora do envio e messageSecret.
    assert.strictEqual(decoded.stickerMessage.audioMessage.ptt, false);
    assert.strictEqual(
      decoded.audioStickerMessage.message.stickerMessage.audioMessage.ptt,
      false,
    );
    assert.ok(Number(decoded.stickerMessage.stickerSentTs) > 0);
    assert.strictEqual(decoded.messageContextInfo.messageSecret.length, 32);
    assert.ok(calls[0][2].messageId);
  });

  it("lê dimensões do WebP e duração/waveform do áudio da figurinha", async () => {
    await mkdir(TEMP_DIR, { recursive: true });
    const { client, calls } = createClientSpy();
    client.message.upload = async (source, options) => ({ mimetype: options.mimetype });
    const socket = createSocketAdapter(client);
    const dir = await mkdtemp(path.join(tmpdir(), "takeshi-wa-"));
    try {
      const stickerPath = path.join(dir, "s.webp");
      const audioPath = path.join(dir, "a.ogg");
      await runFile("ffmpeg", ["-f", "lavfi", "-i", "color=red:size=64x48", "-frames:v", "1", stickerPath], { windowsHide: true });
      await runFile("ffmpeg", ["-f", "lavfi", "-i", "sine=duration=3", "-c:a", "libopus", audioPath], { windowsHide: true });

      await socket.sendAudioSticker("5511999999999@s.whatsapp.net", stickerPath, await readFile(audioPath));

      const { stickerMessage } = calls[0][1];
      assert.strictEqual(stickerMessage.width, 64);
      assert.strictEqual(stickerMessage.height, 48);
      assert.strictEqual(stickerMessage.isAnimated, false);
      assert.strictEqual(stickerMessage.audioMessage.seconds, 3);
      assert.strictEqual(stickerMessage.audioMessage.waveform.length, 64);
      assert.ok(Math.max(...stickerMessage.audioMessage.waveform) === 100);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it("põe o nó biz de lista na lista legada", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);

    await socket.sendMessage("5511999999999@s.whatsapp.net", {
      text: "Escolha",
      buttonText: "Abrir",
      useLegacyList: true,
      sections: [{ title: "A", rows: [{ title: "Um", rowId: "1" }] }],
    });

    const [biz] = calls[0][2].additionalNodes;
    assert.strictEqual(biz.tag, "biz");
    assert.strictEqual(biz.content[0].tag, "list");
    assert.strictEqual(calls[0][2].additionalNodes.length, 1);
  });

  it("marca native_flow como mixed e biz_bot só no privado", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const content = {
      text: "Oi",
      interactiveButtons: [
        { name: "cta_url", buttonParamsJson: JSON.stringify({ display_text: "Site", url: "https://a.b" }) },
        { name: "open_webview", buttonParamsJson: "{}" },
      ],
    };

    await socket.sendMessage("5511999999999@s.whatsapp.net", content);
    await socket.sendMessage("123@g.us", content);

    const [privateNodes, groupNodes] = calls.map((call) => call[2].additionalNodes);
    assert.deepStrictEqual(privateNodes.map((node) => node.tag), ["bot", "biz"]);
    assert.deepStrictEqual(groupNodes.map((node) => node.tag), ["biz"]);
    assert.deepStrictEqual(groupNodes[0].content[0].content[0].attrs, { v: "9", name: "mixed" });
  });

  it("sends the original MP4 dimensions for GIF playback", async () => {
    await mkdir(TEMP_DIR, { recursive: true });

    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const video = await readFile(
      new URL("../../assets/samples/sample-video.mp4", import.meta.url),
    );

    await socket.sendMessage("5511999999999@s.whatsapp.net", {
      video,
      mimetype: "video/mp4",
      gifPlayback: true,
    });

    assert.strictEqual(calls[0][1].width, 640);
    assert.strictEqual(calls[0][1].height, 360);
  });

  it("envia Rich Response com stanza type text", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const message = {
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
          },
        },
      },
    };

    await socket.relayMessage("5511999999999@s.whatsapp.net", message);

    assert.strictEqual(calls.length, 1);
    assert.deepStrictEqual(calls[0][2].additionalAttributes, {
      type: "text",
    });
  });

  it("preserva atributos extras ao corrigir o tipo da Rich Response", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const message = {
      botForwardedMessage: {
        message: {
          richResponseMessage: {
            messageType: 1,
          },
        },
      },
    };

    await socket.relayMessage("5511999999999@s.whatsapp.net", message, {
      additionalAttributes: {
        custom: "value",
        type: "media",
      },
    });

    assert.deepStrictEqual(calls[0][2].additionalAttributes, {
      custom: "value",
      type: "text",
    });
  });

  it("não altera o tipo de outros envelopes", async () => {
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);

    await socket.relayMessage("5511999999999@s.whatsapp.net", {
      conversation: "texto comum",
    });

    assert.equal(calls[0][2]?.additionalAttributes, undefined);
  });
});
