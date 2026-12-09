/**
 * Camada fina em cima do socket da Baileys.
 *
 * O socket já fala sendMessage, groupMetadata e o resto. Aqui só ficam
 * botão/lista/carrossel, figurinha com áudio e o tipo da Rich Response,
 * que a Baileys não monta a partir do DSL antigo.
 *
 * @author Dev Gui
 */
import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import {
  generateMessageIDV2,
  generateWAMessageContent,
  getBizNodeForMessage,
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

// Dimensões e animação que o iOS/Web leem da figurinha; se falhar, envia sem elas.
async function stickerInfo(source) {
  try {
    const image = new webp.Image();
    await image.load(typeof source === "string" ? source : Buffer.from(source));
    return { width: image.width, height: image.height, isAnimated: image.hasAnim };
  } catch {
    return {};
  }
}

function isUploadTooLarge(error) {
  const message = String(error?.message || error || "");
  return message.includes("413");
}

async function mediaForBaileys(source) {
  if (typeof source === "string") {
    return readFile(source);
  }

  if (source instanceof Uint8Array && !Buffer.isBuffer(source)) {
    return Buffer.from(source);
  }

  return source;
}

async function uploadPiece(socket, source, { type, mimetype }) {
  if (typeof socket.uploadMedia === "function") {
    try {
      const uploaded = await socket.uploadMedia(source, { type, mimetype });
      return type === "ptt" ? { ...uploaded, ptt: true } : uploaded;
    } catch (error) {
      if (isUploadTooLarge(error)) {
        throw new AudioStickerUploadTooLargeError(type);
      }
      throw error;
    }
  }

  try {
    const media = await mediaForBaileys(source);
    const content =
      type === "ptt"
        ? { audio: media, mimetype, ptt: true }
        : { [type]: media, mimetype };
    const generated = await generateWAMessageContent(content, {
      upload: socket.waUploadToServer,
    });

    if (type === "ptt") {
      return { ...generated.audioMessage, ptt: true };
    }

    return generated[`${type}Message`] || generated.stickerMessage;
  } catch (error) {
    if (isUploadTooLarge(error)) {
      throw new AudioStickerUploadTooLargeError(type);
    }
    throw error;
  }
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

    return sendMessage(jid, payload, options);
  };

  socket.sendAudioSticker = async (jid, sticker, audio) => {
    let audioMessage = audio;

    if (audio instanceof Uint8Array || typeof audio === "string") {
      audioMessage = {
        ...(await uploadPiece(socket, audio, {
          type: "ptt",
          mimetype: "audio/ogg; codecs=opus",
        })),
        ...(await getAudioInfo(await mediaForBaileys(audio)).catch(() => ({}))),
      };
    }

    const isFile = typeof sticker === "string" || sticker instanceof Uint8Array;
    // iOS e Web só tocam com o áudio marcado como da figurinha (ptt: false),
    // os indicadores de tipo e a hora do envio.
    const stickerMessage = {
      isAvatar: false,
      isAiSticker: false,
      isLottie: false,
      ...(isFile
        ? {
            ...(await uploadPiece(socket, sticker, {
              type: "sticker",
              mimetype: "image/webp",
            })),
            ...(await stickerInfo(sticker)),
          }
        : sticker),
      stickerSentTs: Date.now(),
      contextInfo: undefined,
      audioMessage: { ...audioMessage, ptt: false },
    };
    // O Web precisa da figurinha no campo principal e do messageSecret; o
    // envelope 134 é o que Android e iPhone leem.
    const message = {
      stickerMessage,
      audioStickerMessage: { message: { stickerMessage } },
      messageContextInfo: { messageSecret: randomBytes(32) },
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
