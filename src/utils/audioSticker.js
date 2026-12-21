/**
 * Áudio das figurinhas com áudio, para o rename/take manter o som.
 *
 * O áudio vai no campo 26 da figurinha (direto ou dentro do wrapper 134),
 * mas o WhatsApp não copia esse campo para a citação. Por isso guardamos o
 * áudio pelo id quando a figurinha chega (ou quando o próprio bot envia).
 *
 * @author Dev Gui
 */
import { buffer } from "node:stream/consumers";
import { downloadContentFromMessage, extractMessageContent } from "baileys";
import { getViewOnceMessage, rememberViewOnceMessage } from "./viewOnceCache.js";

const CACHE_TYPE = "audioStickerAudio";

// Áudio de figurinha tem poucos segundos; acima disso nem baixa.
const MAX_AUDIO_BYTES = 5 * 1024 * 1024;

/** Baixa e decifra o áudio de uma figurinha com áudio. */
export async function downloadAudioStickerAudio(audio, socket) {
  if (Number(audio.fileLength) > MAX_AUDIO_BYTES) {
    throw new Error("Áudio da figurinha grande demais.");
  }

  const fetchMedia =
    socket?.downloadContentFromMessage || downloadContentFromMessage;

  return buffer(await fetchMedia(audio, "audio"));
}

/** Lê o áudio de uma figurinha com áudio: campo 26 da figurinha, direto ou dentro do wrapper 134. */
export function getAudioStickerAudio(message) {
  return (
    message?.stickerMessage?.audioMessage ??
    message?.audioStickerMessage?.message?.stickerMessage?.audioMessage ??
    undefined
  );
}

/**
 * shortcut: divide o cache de visualização única (30 min, 300 itens, some no restart);
 * se precisar de mais, criar cache próprio.
 */
export function rememberAudioSticker(chatJid, id, message) {
  const audio = getAudioStickerAudio(extractMessageContent(message) || message);

  if (audio) {
    rememberViewOnceMessage({ chatJid, id, type: CACHE_TYPE, content: audio });
  }
}

/** Áudio da figurinha citada: da própria citação ou do que guardamos quando ela chegou. */
export function getQuotedAudioSticker(webMessage, chatJid) {
  const contextInfo = webMessage?.message?.extendedTextMessage?.contextInfo;
  const quoted = contextInfo?.quotedMessage;

  return (
    getAudioStickerAudio(extractMessageContent(quoted) || quoted) ??
    getViewOnceMessage({ chatJid, id: contextInfo?.stanzaId, type: CACHE_TYPE })
  );
}
