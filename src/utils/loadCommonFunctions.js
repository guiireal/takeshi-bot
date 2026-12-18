/**
 * Funções comuns de uso geral
 * do bot. Não há
 * necessidade de modificar
 * este arquivo.
 *
 * @author Dev Gui
 */
import { delay } from "baileys";
import fs from "node:fs";
import { BOT_EMOJI, TIMEOUT_IN_MILLISECONDS_BY_EVENT } from "../config.js";
import {
  ajustAudioByBuffer,
  hasMessageContent,
  download,
  extractDataFromMessage,
  onlyNumbers,
  removeFileWithTimeout,
} from "./index.js";
import {
  detectImageMimetype,
  detectMimetype,
} from "../services/imageOptimizer.js";

export function loadCommonFunctions({ socket, webMessage }) {
  const {
    args,
    commandName,
    fullArgs,
    fullMessage,
    isReply,
    prefix,
    remoteJid,
    replyLid,
    userLid,
    replyText,
  } = extractDataFromMessage(webMessage);

  if (!remoteJid) {
    return null;
  }

  const isAudio = hasMessageContent(webMessage, "audio");
  const isImage = hasMessageContent(webMessage, "image");
  const isVideo = hasMessageContent(webMessage, "video");
  const isSticker = hasMessageContent(webMessage, "sticker");

  const withRetry = async (fn, maxRetries = 3, delayMs = 1000) => {
    let lastError;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        console.warn(
          `Tentativa ${attempt}/${maxRetries} falhou:`,
          error.message,
        );

        if (attempt < maxRetries) {
          await delay(delayMs * attempt);
        }
      }
    }

    throw new Error(
      `Falha após ${maxRetries} tentativas. Último erro: ${lastError.message}`,
    );
  };

  const sendTypingState = async (anotherJid = "") => {
    const sendToJid = anotherJid || remoteJid;

    await socket.sendPresenceUpdate("composing", sendToJid);

    await delay(TIMEOUT_IN_MILLISECONDS_BY_EVENT);
  };

  const sendRecordState = async (anotherJid = "") => {
    const sendToJid = anotherJid || remoteJid;

    await socket.sendPresenceUpdate("recording", sendToJid);

    await delay(TIMEOUT_IN_MILLISECONDS_BY_EVENT);
  };

  const downloadAudio = async (webMessage, fileName) => {
    return await download(webMessage, fileName, "audio", "mpeg", socket);
  };

  const downloadImage = async (webMessage, fileName) => {
    return await download(webMessage, fileName, "image", "png", socket);
  };

  const downloadSticker = async (webMessage, fileName) => {
    return await download(webMessage, fileName, "sticker", "webp", socket);
  };

  const downloadVideo = async (webMessage, fileName) => {
    return await download(webMessage, fileName, "video", "mp4", socket);
  };

  const sendText = async (text, mentions) => {
    await sendTypingState();

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await socket.sendMessage(remoteJid, {
      text: `${BOT_EMOJI} ${text}`,
      ...optionalParams,
    });
  };

  const sendEditedText = async (text, messageToEdit, mentions) => {
    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await socket.sendMessage(remoteJid, {
      text: `${BOT_EMOJI} ${text}`,
      ...optionalParams,
      edit: messageToEdit.key,
    });
  };

  const sendReply = async (text, mentions) => {
    await sendTypingState();

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await socket.sendMessage(
      remoteJid,
      { text: `${BOT_EMOJI} ${text}`, ...optionalParams },
      { quoted: JSON.parse(JSON.stringify(webMessage)) },
    );
  };

  const sendEditedReply = async (text, messageToEdit, mentions) => {
    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await socket.sendMessage(
      remoteJid,
      {
        text: `${BOT_EMOJI} ${text}`,
        ...optionalParams,
        edit: messageToEdit.key,
      },
      { quoted: JSON.parse(JSON.stringify(webMessage)) },
    );
  };

  const sendContact = async (phoneNumber, displayName) => {
    const phoneNumberHidrated = onlyNumbers(phoneNumber);

    const vcard =
      "BEGIN:VCARD\n" +
      "VERSION:3.0\n" +
      `FN:${displayName}\n` +
      `TEL;type=CELL;type=VOICE;waid=${phoneNumberHidrated}:${phoneNumber}\n` +
      "END:VCARD";

    await socket.sendMessage(remoteJid, {
      contacts: {
        displayName,
        contacts: [{ vcard }],
      },
    });
  };

  const sendLocation = async (latitude, longitude) => {
    await socket.sendMessage(remoteJid, {
      location: {
        degreesLatitude: latitude,
        degreesLongitude: longitude,
      },
    });
  };

  const sendReact = async (emoji, msgKey = webMessage.key) => {
    return await socket.sendMessage(remoteJid, {
      react: {
        text: emoji,
        key: msgKey,
      },
    });
  };

  const sendSuccessReact = async () => {
    return await sendReact("✅");
  };

  const sendWaitReact = async () => {
    return await sendReact("⏳");
  };

  const sendWarningReact = async () => {
    return await sendReact("⚠️");
  };

  const sendErrorReact = async () => {
    return await sendReact("❌");
  };

  const sendSuccessReply = async (text, mentions) => {
    await sendSuccessReact();
    return await sendReply(`✅ ${text}`, mentions);
  };

  const sendWaitReply = async (text, mentions) => {
    await sendWaitReact();
    return await sendReply(
      `⏳ Aguarde! ${text || "Carregando dados..."}`,
      mentions,
    );
  };

  const sendWarningReply = async (text, mentions) => {
    await sendWarningReact();
    return await sendReply(`⚠️ Atenção! ${text}`, mentions);
  };

  const sendErrorReply = async (text, mentions) => {
    await sendErrorReact();
    return await sendReply(`❌ Erro! ${text}`, mentions);
  };

  const sendStickerFromFile = async (file, quoted = true) => {
    const quotedObject = quoted
      ? { quoted: webMessage }
      : {};
    return await socket.sendMessage(
      remoteJid,
      {
        sticker: fs.readFileSync(file),
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendStickerFromURL = async (url, quoted = true) => {
    const quotedObject = quoted
      ? { quoted: webMessage }
      : {};

    return await withRetry(async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch sticker from URL: ${response.statusText}`);
      }

      const stickerBuffer = Buffer.from(await response.arrayBuffer());

      return await socket.sendMessage(
        remoteJid,
        {
          sticker: stickerBuffer,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendImageFromFile = async (
    file,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await withRetry(async () => {
      const imageBuffer = fs.readFileSync(file);
      const mimetype = await detectImageMimetype(imageBuffer, "image/jpeg");

      return await socket.sendMessage(
        remoteJid,
        {
          image: imageBuffer,
          mimetype,
          caption: caption ? `${BOT_EMOJI} ${caption}` : "",
          ...optionalParams,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendImageFromURL = async (
    url,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await withRetry(async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch image from URL: ${response.statusText}`);
      }

      const imageBuffer = Buffer.from(await response.arrayBuffer());
      const mimetype = await detectImageMimetype(imageBuffer, "image/jpeg");

      return await socket.sendMessage(
        remoteJid,
        {
          image: imageBuffer,
          mimetype,
          caption: caption ? `${BOT_EMOJI} ${caption}` : "",
          ...optionalParams,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendImageFromBuffer = async (
    buffer,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await withRetry(async () => {
      const mimetype = await detectImageMimetype(buffer, "image/jpeg");

      return await socket.sendMessage(
        remoteJid,
        {
          image: buffer,
          mimetype,
          caption: caption ? `${BOT_EMOJI} ${caption}` : "",
          ...optionalParams,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendAlbumFromImages = async (images, caption = "", mentions = null) => {
    if (!images.length) {
      return null;
    }

    const optionalParams = mentions?.length ? { mentions } : {};

    let album = null;

    try {
      // A Baileys só aceita `album`; com `albumMessage` ela recusa ("Invalid media type") e o álbum saía solto.
      album = await socket.sendMessage(remoteJid, {
        album: { expectedImageCount: images.length },
      });
    } catch {
      album = null;
    }

    // Fallback: se o cliente não aceitar a mensagem-pai do álbum, entrega as
    // imagens separadamente.
    if (!album) {
      for (const image of images) {
        await withRetry(() =>
          socket.sendMessage(remoteJid, {
            image: image.imageBuffer,
            mimetype: image.mimetype,
            caption: caption ? `${BOT_EMOJI} ${caption}` : "",
            ...optionalParams,
          }),
        );
      }

      return null;
    }

    for (const [index, image] of images.entries()) {
      await withRetry(() =>
        socket.sendMessage(remoteJid, {
          image: image.imageBuffer,
          mimetype: image.mimetype,
          caption: index === 0 && caption ? `${BOT_EMOJI} ${caption}` : "",
          association: { type: "MEDIA_ALBUM", parent: album.key },
          ...optionalParams,
        }),
      );
    }

    return album;
  };

  const sendAlbumFromURLs = async (urls, caption = "", mentions = null) => {
    const albumUrls = (urls || [])
      .filter((url) => typeof url === "string" && url.length)
      .slice(0, 10);

    if (!albumUrls.length) {
      return null;
    }

    const images = await Promise.all(
      albumUrls.map(async (url) => {
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(
            `Failed to fetch image from URL: ${response.statusText}`,
          );
        }

        const imageBuffer = Buffer.from(await response.arrayBuffer());
        const mimetype = await detectImageMimetype(imageBuffer, "image/jpeg");

        return { imageBuffer, mimetype };
      }),
    );

    return await sendAlbumFromImages(images, caption, mentions);
  };

  const sendAlbumFromFiles = async (files, caption = "", mentions = null) => {
    const albumFiles = (files || [])
      .filter((file) => typeof file === "string" && file.length)
      .slice(0, 10);

    if (!albumFiles.length) {
      return null;
    }

    const images = await Promise.all(
      albumFiles.map(async (file) => {
        const imageBuffer = fs.readFileSync(file);
        const mimetype = await detectImageMimetype(imageBuffer, "image/jpeg");

        return { imageBuffer, mimetype };
      }),
    );

    return await sendAlbumFromImages(images, caption, mentions);
  };

  const sendAlbumFromBuffer = async (buffers, caption = "", mentions = null) => {
    const albumBuffers = (Array.isArray(buffers) ? buffers : [buffers])
      .filter((buffer) => Buffer.isBuffer(buffer))
      .slice(0, 10);

    if (!albumBuffers.length) {
      return null;
    }

    const images = await Promise.all(
      albumBuffers.map(async (buffer) => {
        const mimetype = await detectImageMimetype(buffer, "image/jpeg");

        return { imageBuffer: buffer, mimetype };
      }),
    );

    return await sendAlbumFromImages(images, caption, mentions);
  };

  const sendVideoFromFile = async (
    file,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    const videoBuffer = fs.readFileSync(file);
    const mimetype = await detectMimetype(videoBuffer, "video/mp4");

    return await socket.sendMessage(
      remoteJid,
      {
        video: videoBuffer,
        mimetype,
        caption: caption ? `${BOT_EMOJI} ${caption}` : "",
        ...optionalParams,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendAudioFromFile = async (
    filePath,
    asVoice = false,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    const audioBuffer = fs.readFileSync(filePath);

    const {
      audioPath,
      audioBuffer: processedBuffer,
      oldAudioPath,
      mimetype,
    } = await ajustAudioByBuffer(audioBuffer, asVoice);

    if (asVoice) {
      await sendRecordState();
    }

    if (audioPath) removeFileWithTimeout(audioPath);
    if (oldAudioPath) removeFileWithTimeout(oldAudioPath);

    return await socket.sendMessage(
      remoteJid,
      {
        audio: processedBuffer,
        mimetype,
        ptt: asVoice,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendAudioFromBuffer = async (
    buffer,
    asVoice = false,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    const {
      audioPath,
      audioBuffer: processedBuffer,
      oldAudioPath,
      mimetype,
    } = await ajustAudioByBuffer(buffer, asVoice);

    if (asVoice) {
      await sendRecordState();
    }

    if (audioPath) removeFileWithTimeout(audioPath);
    if (oldAudioPath) removeFileWithTimeout(oldAudioPath);

    return await socket.sendMessage(
      remoteJid,
      {
        audio: processedBuffer,
        mimetype,
        ptt: asVoice,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendAudioFromURL = async (url, asVoice = false, quoted = true, beforeSend) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    const [audioBuffer] = await Promise.all([
      fetch(url).then(async (response) => {
        if (!response.ok) {
          throw new Error(`Failed to fetch audio from URL: ${response.statusText}`);
        }
        return Buffer.from(await response.arrayBuffer());
      }),
      beforeSend,
    ]);

    const {
      audioPath,
      audioBuffer: processedBuffer,
      oldAudioPath,
      mimetype,
    } = await ajustAudioByBuffer(audioBuffer, asVoice);

    if (audioPath) removeFileWithTimeout(audioPath);
    if (oldAudioPath) removeFileWithTimeout(oldAudioPath);

    if (asVoice) {
      await sendRecordState();
    }
    return await socket.sendMessage(
      remoteJid,
      {
        audio: processedBuffer,
        mimetype,
        ptt: asVoice,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendVideoFromURL = async (
    url,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await withRetry(async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch video from URL: ${response.statusText}`);
      }

      const videoBuffer = Buffer.from(await response.arrayBuffer());
      const mimetype = await detectMimetype(videoBuffer, "video/mp4");

      return await socket.sendMessage(
        remoteJid,
        {
          video: videoBuffer,
          mimetype,
          caption: caption ? `${BOT_EMOJI} ${caption}` : "",
          ...optionalParams,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendGifFromFile = async (
    file,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};
    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    const videoBuffer = fs.readFileSync(file);
    const mimetype = await detectMimetype(videoBuffer, "video/mp4");

    return await socket.sendMessage(
      remoteJid,
      {
        video: videoBuffer,
        mimetype,
        caption: caption ? `${BOT_EMOJI} ${caption}` : "",
        gifPlayback: true,
        ...optionalParams,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendGifFromURL = async (
    url,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};
    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    return await withRetry(async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch gif from URL: ${response.statusText}`);
      }

      const gifBuffer = Buffer.from(await response.arrayBuffer());
      const mimetype = await detectMimetype(gifBuffer, "video/mp4");

      return await socket.sendMessage(
        remoteJid,
        {
          video: gifBuffer,
          mimetype,
          caption: caption ? `${BOT_EMOJI} ${caption}` : "",
          gifPlayback: true,
          ...optionalParams,
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendGifFromBuffer = async (
    buffer,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};
    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    const mimetype = await detectMimetype(buffer, "video/mp4");

    return await socket.sendMessage(
      remoteJid,
      {
        video: buffer,
        mimetype,
        caption: caption ? `${BOT_EMOJI} ${caption}` : "",
        gifPlayback: true,
        ...optionalParams,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendDocumentFromFile = async (
    file,
    mimetype,
    fileName,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};
    return await socket.sendMessage(
      remoteJid,
      {
        document: fs.readFileSync(file),
        mimetype: mimetype || "application/octet-stream",
        fileName: fileName || "documento.pdf",
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendDocumentFromURL = async (
    url,
    mimetype,
    fileName,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    return await withRetry(async () => {
      const response = await fetch(url);

      if (!response.ok) {
        throw new Error(`Failed to fetch document from URL: ${response.statusText}`);
      }

      const documentBuffer = Buffer.from(await response.arrayBuffer());

      return await socket.sendMessage(
        remoteJid,
        {
          document: documentBuffer,
          mimetype: mimetype || "application/octet-stream",
          fileName: fileName || "documento.pdf",
        },
        {
          ...quotedObject,
        },
      );
    });
  };

  const sendDocumentFromBuffer = async (
    buffer,
    mimetype,
    fileName,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};
    return await socket.sendMessage(
      remoteJid,
      {
        document: buffer,
        mimetype: mimetype || "application/octet-stream",
        fileName: fileName || "documento.pdf",
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendVideoFromBuffer = async (
    buffer,
    caption = "",
    mentions = null,
    quoted = true,
  ) => {
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    let optionalParams = {};

    if (mentions?.length) {
      optionalParams = { mentions };
    }

    const mimetype = await detectMimetype(buffer, "video/mp4");

    return await socket.sendMessage(
      remoteJid,
      {
        video: buffer,
        mimetype,
        caption: caption ? `${BOT_EMOJI} ${caption}` : "",
        ...optionalParams,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendStickerFromBuffer = async (buffer, quoted = true) => {
    const quotedObject = quoted
      ? { quoted: webMessage }
      : {};
    return await socket.sendMessage(
      remoteJid,
      {
        sticker: buffer,
      },
      {
        ...quotedObject,
      },
    );
  };

  const sendPoll = async (title, options, singleChoice = false) => {
    return await socket.sendMessage(remoteJid, {
      poll: {
        name: `${BOT_EMOJI} ${title}`,
        selectableCount: singleChoice ? 1 : 0,
        toAnnouncementGroup: true,
        values: options.map((option) => option.optionName),
      },
    });
  };

  const sendInteractivePayload = async (options = {}) => {
    const { quoted = false, ...content } = options;
    const quotedObject = quoted
      ? { quoted: JSON.parse(JSON.stringify(webMessage)) }
      : {};

    return await socket.sendMessage(remoteJid, content, quotedObject);
  };

  const sendList = async (options = {}) => {
    return await sendInteractivePayload(options);
  };

  const sendButtons = async (options = {}) => {
    return await sendInteractivePayload(options);
  };

  const sendCarousel = async (options = {}) => {
    return await sendInteractivePayload(options);
  };

  const isGroup = !!remoteJid?.endsWith("@g.us");
  const isGroupWithLid = !!userLid?.endsWith("@lid");

  const deleteMessage = async (key) => {
    const { id, remoteJid, participant } = key;

    const deleteKey = {
      remoteJid,
      fromMe: false,
      id,
      participant,
    };

    await socket.sendMessage(remoteJid, { delete: deleteKey });
  };

  const getGroupMetadata = async (groupJid = remoteJid) => {
    if (!groupJid.endsWith("@g.us")) {
      return null;
    }

    return await socket.groupMetadata(groupJid);
  };

  const getGroupName = async (groupJid = remoteJid) => {
    if (!groupJid.endsWith("@g.us")) {
      return null;
    }

    const metadata = await getGroupMetadata(groupJid);
    return metadata?.subject || "";
  };

  const getGroupOwner = async (groupJid = remoteJid) => {
    if (!groupJid.endsWith("@g.us")) {
      return null;
    }

    const metadata = await getGroupMetadata(groupJid);
    return metadata?.owner || "";
  };

  const getGroupParticipants = async (groupJid = remoteJid) => {
    if (!groupJid.endsWith("@g.us")) {
      return [];
    }

    const metadata = await getGroupMetadata(groupJid);
    return metadata?.participants || [];
  };

  const getGroupAdmins = async (groupJid = remoteJid) => {
    if (!groupJid.endsWith("@g.us")) {
      return [];
    }

    const participants = await getGroupParticipants(groupJid);
    return participants
      .filter((p) => p.admin === "admin" || p.admin === "superadmin")
      .map((p) => p.id);
  };

  return {
    args,
    commandName,
    fullArgs,
    fullMessage,
    isGroup,
    isGroupWithLid,
    isAudio,
    isImage,
    isReply,
    isSticker,
    isVideo,
    prefix,
    remoteJid,
    replyLid,
    socket,
    userLid,
    replyText,
    webMessage,
    deleteMessage,
    downloadAudio,
    downloadImage,
    downloadSticker,
    downloadVideo,
    getGroupAdmins,
    getGroupMetadata,
    getGroupName,
    getGroupOwner,
    getGroupParticipants,
    sendAlbumFromBuffer,
    sendAlbumFromFiles,
    sendAlbumFromURLs,
    sendAudioFromBuffer,
    sendAudioFromFile,
    sendAudioFromURL,
    sendButtons,
    sendCarousel,
    sendContact,
    sendDocumentFromBuffer,
    sendDocumentFromFile,
    sendDocumentFromURL,
    sendEditedReply,
    sendEditedText,
    sendErrorReact,
    sendErrorReply,
    sendGifFromBuffer,
    sendGifFromFile,
    sendGifFromURL,
    sendImageFromBuffer,
    sendImageFromFile,
    sendImageFromURL,
    sendList,
    sendLocation,
    sendPoll,
    sendReact,
    sendReply,
    sendStickerFromBuffer,
    sendStickerFromFile,
    sendStickerFromURL,
    sendSuccessReact,
    sendSuccessReply,
    sendText,
    sendVideoFromBuffer,
    sendVideoFromFile,
    sendVideoFromURL,
    sendWaitReact,
    sendWaitReply,
    sendWarningReact,
    sendWarningReply,
  };
}
