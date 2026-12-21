import assert from "node:assert";
import { execFile } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { describe, it } from "node:test";
import { generateWAMessageContent, getMediaKeys, proto } from "baileys";
import { TEMP_DIR } from "../config.js";
import { AudioStickerUploadTooLargeError } from "../errors/index.js";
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

  // Figurinha e áudio de verdade: a Baileys valida o som (Ogg Opus, até 30 s) antes de subir.
  async function audioStickerFiles(dir, { audioSeconds = 3 } = {}) {
    const stickerPath = path.join(dir, "s.webp");
    const audioPath = path.join(dir, "a.ogg");
    await runFile("ffmpeg", ["-f", "lavfi", "-i", "color=red:size=64x48", "-frames:v", "1", stickerPath], { windowsHide: true });
    await runFile("ffmpeg", ["-f", "lavfi", "-i", `sine=duration=${audioSeconds}`, "-c:a", "libopus", audioPath], { windowsHide: true });
    return { stickerPath, audio: await readFile(audioPath) };
  }

  function fakeUpload(uploads, reject = () => false) {
    return async (filePath, { mediaType }) => {
      uploads.push(mediaType);
      if (reject(mediaType)) throw new Error("media upload failed with status 413");
      return { mediaUrl: `https://mmg.invalid/${mediaType}`, directPath: `/${mediaType}` };
    };
  }

  it("monta a figurinha com áudio pela Baileys e completa o que iOS e Web exigem", async () => {
    await mkdir(TEMP_DIR, { recursive: true });
    const { client, calls } = createClientSpy();
    const uploads = [];
    const encrypted = {};
    const upload = fakeUpload(uploads);
    client.waUploadToServer = async (filePath, options) => {
      encrypted[options.mediaType] = await readFile(filePath);
      return upload(filePath, options);
    };
    const socket = createSocketAdapter(client);
    const dir = await mkdtemp(path.join(tmpdir(), "takeshi-wa-"));
    try {
      const { stickerPath, audio } = await audioStickerFiles(dir);
      const result = await socket.sendAudioSticker("5511999999999@s.whatsapp.net", stickerPath, audio);

      assert.deepStrictEqual(uploads.sort(), ["audio", "sticker"]);
      assert.strictEqual(result.key.id, "message-id");
      assert.strictEqual(calls.length, 1);
      assert.ok(calls[0][2].messageId);

      const { Message } = proto;
      const bytes = Buffer.from(Message.encode(calls[0][1]).finish());
      const decoded = Message.decode(bytes);
      // Campo 134 (tag b2 08) com a figurinha e o áudio no campo 26 (tag d2 01).
      assert.ok(bytes.includes(Buffer.from([0xb2, 0x08])));
      assert.ok(bytes.includes(Buffer.from([0xd2, 0x01])));
      // A figurinha vai só dentro do 134: repetida na raiz, Web e iOS descartam.
      assert.strictEqual(decoded.stickerMessage, null);
      const { stickerMessage } = decoded.audioStickerMessage.message;
      assert.strictEqual(stickerMessage.directPath, "/sticker");
      assert.strictEqual(stickerMessage.width, 64);
      assert.strictEqual(stickerMessage.height, 48);
      assert.strictEqual(stickerMessage.isAnimated, true);
      assert.ok(Number(stickerMessage.stickerSentTs) > 0);
      const { audioMessage } = stickerMessage;
      assert.strictEqual(audioMessage.directPath, "/audio");
      assert.ok(!Object.hasOwn(audioMessage, "ptt"));
      assert.strictEqual(audioMessage.seconds, 3);
      assert.strictEqual(audioMessage.waveform.length, 64);
      assert.strictEqual(Math.max(...audioMessage.waveform), 100);
      // Sidecar conferido contra o arquivo cifrado que a Baileys subiu (menor que 64 KB: um bloco).
      const { iv, macKey } = await getMediaKeys(audioMessage.mediaKey, "audio");
      const mac = createHmac("sha256", macKey).update(iv).update(encrypted.audio.subarray(0, -10)).digest();
      assert.deepStrictEqual(Buffer.from(audioMessage.streamingSidecar), mac.subarray(0, 10));
      assert.strictEqual(decoded.messageContextInfo.messageSecret.length, 32);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  for (const media of ["sticker", "audio"]) {
    it(`diz que foi ${media === "audio" ? "o áudio" : "a figurinha"} que o upload recusou com 413`, async () => {
      await mkdir(TEMP_DIR, { recursive: true });
      const { client, calls } = createClientSpy();
      client.waUploadToServer = fakeUpload([], (type) => type === media);
      const socket = createSocketAdapter(client);
      const dir = await mkdtemp(path.join(tmpdir(), "takeshi-wa-"));
      try {
        const { stickerPath, audio } = await audioStickerFiles(dir);
        await assert.rejects(
          socket.sendAudioSticker("5511999999999@s.whatsapp.net", stickerPath, audio),
          (error) => error instanceof AudioStickerUploadTooLargeError
            && error.media === (media === "audio" ? "ptt" : "sticker"),
        );
        assert.strictEqual(calls.length, 0);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
  }

  it("manda a nota de voz com as ondas do áudio", async () => {
    await mkdir(TEMP_DIR, { recursive: true });
    const { client, calls } = createClientSpy();
    const socket = createSocketAdapter(client);
    const dir = await mkdtemp(path.join(tmpdir(), "takeshi-wa-"));
    try {
      const { audio } = await audioStickerFiles(dir);
      await socket.sendMessage("5511999999999@s.whatsapp.net", {
        audio,
        mimetype: "audio/ogg; codecs=opus",
        ptt: true,
      });

      const [[, content]] = calls;
      assert.strictEqual(content.waveform.length, 64);
      assert.strictEqual(Math.max(...content.waveform), 100);
      // A Baileys usa a waveform pronta em vez de tentar o audio-decode, que não está instalado.
      const message = await generateWAMessageContent(content, {
        upload: async () => ({ mediaUrl: "https://mmg.invalid/audio", directPath: "/audio" }),
      });
      assert.deepStrictEqual([...message.audioMessage.waveform], [...content.waveform]);
      assert.strictEqual(message.audioMessage.ptt, true);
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
