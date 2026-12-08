/**
 * Camada fina em cima do socket da Baileys.
 *
 * O socket já fala sendMessage, groupMetadata e o resto. Aqui só ficam
 * botão/lista/carrossel, figurinha com áudio e o tipo da Rich Response,
 * que a Baileys não monta a partir do DSL antigo.
 *
 * @author Dev Gui
 */
import { readFile } from "node:fs/promises";
import { generateWAMessageContent, proto } from "baileys";
import { AudioStickerUploadTooLargeError } from "../errors/index.js";
import { rememberAudioSticker } from "../utils/audioSticker.js";
import { probeMp4Dimensions } from "../utils/index.js";
import { installProtoExtensions } from "../utils/protoExtensions.js";
import { buildInteractiveContent } from "./interactiveMessages.js";

installProtoExtensions();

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

// A zapo punha esse nó sozinha; a Baileys não, e sem ele o WhatsApp não
// executa botões native_flow (open_webview, cta_url etc.).
function withNativeFlowNode(jid, message, options = {}) {
  const inner = message.viewOnceMessageV2?.message || message;

  if (!inner.interactiveMessage) {
    return options;
  }

  // Marca o remetente como bot de empresa; os forks só mandam em conversa privada.
  const botNode = jid.endsWith("@g.us")
    ? []
    : [{ tag: "bot", attrs: { biz_bot: "1" } }];

  return {
    ...options,
    additionalNodes: [
      ...(options.additionalNodes || []),
      ...botNode,
      {
        tag: "biz",
        attrs: {},
        content: [
          {
            tag: "interactive",
            attrs: { type: "native_flow", v: "1" },
            content: [{ tag: "native_flow", attrs: { v: "9", name: "mixed" } }],
          },
        ],
      },
    ],
  };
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
        withNativeFlowNode(jid, interactive, options),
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
      audioMessage = await uploadPiece(socket, audio, {
        type: "ptt",
        mimetype: "audio/ogg; codecs=opus",
      });
    }

    const stickerMessage = {
      ...(typeof sticker === "string" || sticker instanceof Uint8Array
        ? await uploadPiece(socket, sticker, {
            type: "sticker",
            mimetype: "image/webp",
          })
        : sticker),
      contextInfo: undefined,
      audioMessage,
    };
    const message = {
      stickerMessage,
      audioStickerMessage: { message: { stickerMessage } },
    };
    const sent = await socket.relayMessage(jid, message);
    const id = typeof sent === "object" ? sent?.key?.id || sent?.id : sent;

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
