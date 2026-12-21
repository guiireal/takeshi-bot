/**
 * Camada fina em cima do socket da Baileys.
 *
 * O socket já fala sendMessage, groupMetadata e o resto. Aqui só ficam
 * botão/lista/carrossel, figurinha com áudio e o tipo da Rich Response,
 * que a Baileys não monta a partir do DSL antigo.
 *
 * @author Dev Gui
 */
import { createCipheriv, createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import { buffer } from "node:stream/consumers";
import {
  downloadContentFromMessage,
  generateMessageIDV2,
  generateWAMessageContent,
  getBizNodeForMessage,
  getMediaKeys,
  proto,
} from "baileys";
import webp from "node-webpmux";
import { AudioStickerUploadTooLargeError } from "../errors/index.js";
import { rememberAudioSticker } from "../utils/audioSticker.js";
import { getAudioInfo, probeMp4Dimensions } from "../utils/index.js";
import { buildInteractiveContent } from "./interactiveMessages.js";

function withRichResponseType(message, options = {}) {
  if (!message?.botForwardedMessage?.message?.richResponseMessage) {
    return options;
  }

  return {
    ...options,
    additionalAttributes: {
      ...options.additionalAttributes,
      type: "text",
    },
  };
}

// O relayMessage não põe o nó <biz>; sem ele o WhatsApp descarta lista e
// botões e não executa native_flow (open_webview, cta_url etc.).
function withBizNode(jid, message, options = {}) {
  const bizNode = getBizNodeForMessage(message);

  if (!bizNode) {
    return options;
  }

  const flow = bizNode.content[0]?.content?.[0];
  const isNativeFlow = flow?.tag === "native_flow";

  if (isNativeFlow) {
    // "mixed" aceita qualquer combinação (cta_url + open_webview); o nome do 1º botão não.
    flow.attrs = { v: "9", name: "mixed" };
  }

  // Marca o remetente como bot de empresa; os forks só mandam em conversa privada.
  const botNode = isNativeFlow && !jid.endsWith("@g.us")
    ? [{ tag: "bot", attrs: { biz_bot: "1" } }]
    : [];

  return {
    ...options,
    additionalNodes: [...(options.additionalNodes || []), ...botNode, bizNode],
  };
}

// Dimensões que o iOS/Web leem da figurinha e a Baileys não preenche; se falhar, envia sem elas.
async function stickerSize(media) {
  try {
    const image = new webp.Image();
    await image.load(media);
    return { width: image.width, height: image.height };
  } catch {
    return {};
  }
}

// A Baileys não gera o sidecar: HMAC de cada bloco de 64 KB (+16 bytes) de IV + cifrado.
async function streamingSidecar(media, mediaKey) {
  const { iv, cipherKey, macKey } = await getMediaKeys(mediaKey, "audio");
  const cipher = createCipheriv("aes-256-cbc", cipherKey, iv);
  const data = Buffer.concat([iv, cipher.update(media), cipher.final()]);
  const macs = [];
  for (let start = 0; start < data.length; start += 65536) {
    const chunk = data.subarray(start, start + 65536 + 16);
    macs.push(createHmac("sha256", macKey).update(chunk).digest().subarray(0, 10));
  }
  return Buffer.concat(macs);
}

// O envio nativo só aceita arquivo ou buffer; figurinha/áudio citados vêm como mensagem já enviada.
async function mediaBuffer(source, type) {
  if (typeof source === "string") {
    return readFile(source);
  }

  if (source instanceof Uint8Array) {
    return Buffer.from(source);
  }

  return buffer(await downloadContentFromMessage(source, type));
}

/**
 * @param {import("baileys").WASocket} socket
 */
export function attachSendHelpers(socket) {
  const sendMessage = socket.sendMessage.bind(socket);
  const relayMessage = socket.relayMessage.bind(socket);

  socket.relayMessage = async (jid, message, options = {}) =>
    relayMessage(jid, message, withRichResponseType(message, options));

  socket.sendMessage = async (jid, content = {}, options = {}) => {
    const interactive = await buildInteractiveContent(socket, content);

    if (interactive) {
      const id = await socket.relayMessage(
        jid,
        interactive,
        withBizNode(jid, interactive, options),
      );
      return typeof id === "object" && id?.key
        ? id
        : { key: { remoteJid: jid, fromMe: true, id } };
    }

    let payload = content;

    if (
      payload.video &&
      payload.gifPlayback &&
      payload.video instanceof Uint8Array &&
      !payload.width
    ) {
      const dimensions = await probeMp4Dimensions(payload.video);

      if (dimensions) {
        payload = { ...payload, ...dimensions };
      }
    }

    // A Baileys só gera as ondas da nota de voz com o pacote opcional
    // audio-decode; sem ele a nota chega sem waveform. O ffmpeg já gera.
    if (
      payload.audio instanceof Uint8Array &&
      payload.ptt &&
      !payload.waveform
    ) {
      const { waveform } = await getAudioInfo(payload.audio).catch(() => ({}));

      if (waveform) {
        payload = { ...payload, waveform };
      }
    }

    return sendMessage(jid, payload, options);
  };

  socket.sendAudioSticker = async (jid, sticker, audio) => {
    const [stickerMedia, sound] = await Promise.all([
      mediaBuffer(sticker, "sticker"),
      mediaBuffer(audio, "audio"),
    ]);
    // A Baileys sobe as duas mídias juntas; guarda qual upload falhou para o
    // sticker-audio reduzir só ela.
    let failedMedia;
    const upload = async (filePath, options) => {
      try {
        return await socket.waUploadToServer(filePath, options);
      } catch (error) {
        failedMedia ??= options.mediaType === "audio" ? "ptt" : "sticker";
        throw error;
      }
    };
    let content;
    try {
      content = await generateWAMessageContent({ sticker: stickerMedia, sound }, { upload, jid });
    } catch (error) {
      const message = String(error?.message || error || "");
      if (message.includes("larger than 1 MB")) {
        throw new AudioStickerUploadTooLargeError("ptt");
      }
      if (failedMedia && message.includes("413")) {
        throw new AudioStickerUploadTooLargeError(failedMedia);
      }
      throw error;
    }

    // A Baileys monta e sobe a figurinha com áudio (wrapper 134, messageSecret).
    // Para iOS e Web completamos isAnimated (mesmo em figurinha parada), duração,
    // waveform, sidecar, a hora do envio e os indicadores de tipo.
    const { stickerMessage } = content.audioStickerMessage.message;
    Object.assign(stickerMessage, {
      isAnimated: true,
      stickerSentTs: Date.now(),
      isAvatar: false,
      isAiSticker: false,
      isLottie: false,
      ...(await stickerSize(stickerMedia)),
    });
    const { audioMessage } = stickerMessage;
    Object.assign(audioMessage, {
      ...(await getAudioInfo(sound).catch(() => ({}))),
      streamingSidecar: await streamingSidecar(sound, audioMessage.mediaKey),
    });
    // Como no envio nativo, sem a tag ptt (proto2 gravaria o false no fio).
    delete audioMessage.ptt;
    // Só o 134: com a figurinha também na raiz, Web e iOS descartam a mensagem.
    const message = {
      audioStickerMessage: content.audioStickerMessage,
      messageContextInfo: content.messageContextInfo,
    };
    const messageId = generateMessageIDV2(socket.user?.id);
    const sent = await socket.relayMessage(jid, message, { messageId });
    const id = (typeof sent === "object" ? sent?.key?.id || sent?.id : sent) || messageId;

    rememberAudioSticker(jid, id, message);

    return {
      key: {
        remoteJid: jid,
        fromMe: true,
        id,
      },
    };
  };

  return socket;
}

/**
 * Testes antigos injetam um cliente `{ message: { send, upload } }`.
 * O socket de produção já é o da Baileys e passa direto.
 */
export function createSocketAdapter(client) {
  if (client?.sendMessage && client?.relayMessage) {
    return attachSendHelpers(client);
  }

  return attachSendHelpers({
    uploadMedia: client?.message?.upload,
    waUploadToServer: client?.waUploadToServer,
    async sendMessage(jid, content, options) {
      const result = await client.message.send(
        jid,
        legacyClientPayload(content),
        options,
      );
      const id = result?.key?.id || result?.id || "message-id";

      return { ...result, key: result?.key || { remoteJid: jid, fromMe: true, id } };
    },
    async relayMessage(jid, message, options) {
      const result = await client.message.send(jid, message, options);
      const id = result?.key?.id || result?.id || "message-id";

      return { ...result, key: result?.key || { remoteJid: jid, fromMe: true, id } };
    },
  });
}

function legacyClientPayload(content) {
  if (!content?.react) {
    return content;
  }

  return {
    type: "reaction",
    emoji: content.react.text,
    target: content.react.key,
  };
}

export { proto };
