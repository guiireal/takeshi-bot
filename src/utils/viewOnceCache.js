/**
 * Cache em memória do conteúdo de mensagens de visualização única.
 *
 * O WhatsApp remove o texto e a URL da mídia quando a mensagem é citada
 * (contextInfo.quotedMessage só traz `viewOnce: true`). A Baileys, ao
 * contrário da zapo, também entrega a original sem `url`/`directPath`:
 * a URL só volta num pedido de reupload (`updateMediaMessage`). Guardamos
 * o conteúdo quando a original chega, por um tempo curto e preso ao chat
 * de origem, sem salvar o arquivo de mídia.
 *
 * Volátil de propósito: se o bot reiniciar ou o prazo vencer, o comando
 * volta a falhar como antes, nunca revela nada além do que o bot recebeu.
 */

const VIEW_ONCE_TTL_MS = 30 * 60 * 1000;
const MAX_ENTRIES = 300;
const MEDIA_TYPES = [
  "imageMessage",
  "videoMessage",
  "audioMessage",
  "extendedTextMessage",
];
const WRAPPERS = [
  "ephemeralMessage",
  "viewOnceMessage",
  "viewOnceMessageV2",
  "viewOnceMessageV2Extension",
  "documentWithCaptionMessage",
  "editedMessage",
  "associatedChildMessage",
  // Figurinha com áudio: a figurinha (e o campo 26 com o som) vêm dentro do wrapper 134.
  "audioStickerMessage",
];

const cache = new Map();

/**
 * Abre ephemeral/view-once/edited até o conteúdo. `viewOnce` só fica true
 * se um wrapper de visualização única foi atravessado.
 */
export function unwrapMessageContent(message) {
  let current = message;
  let viewOnce = false;

  for (let depth = 0; depth < 5 && current; depth++) {
    const wrapper = WRAPPERS.find((key) => current[key]?.message);

    if (!wrapper) {
      break;
    }

    if (wrapper.startsWith("viewOnce")) {
      viewOnce = true;
    }

    current = current[wrapper].message;
  }

  return { message: current, viewOnce };
}

export function hasMediaLocation(content) {
  return Boolean(content?.directPath || content?.url);
}

/** mediaKey vazio (Uint8Array de tamanho 0) não decifra nada. */
export function hasUsableMediaKey(content) {
  const mediaKey = content?.mediaKey;
  const length = mediaKey?.length ?? mediaKey?.byteLength ?? 0;

  return length > 0;
}

/**
 * Conteúdo de visualização única de um evento da Baileys, já desembrulhado.
 * Mensagem temporária comum não entra.
 */
export function viewOnceFromEvent(event) {
  const { message, viewOnce } = unwrapMessageContent(event?.message);
  const type = MEDIA_TYPES.find((key) => message?.[key]);

  if (!type) {
    return null;
  }

  const content = message[type];

  if (!viewOnce && !content?.viewOnce) {
    return null;
  }

  return { type, content };
}

function keyOf(chatJid, id) {
  return `${chatJid}:${id}`;
}

function prune() {
  const now = Date.now();

  for (const [key, entry] of cache) {
    if (now - entry.ts > VIEW_ONCE_TTL_MS) {
      cache.delete(key);
    }
  }

  while (cache.size > MAX_ENTRIES) {
    cache.delete(cache.keys().next().value);
  }
}

function readValidEntry(chatJid, id) {
  if (!chatJid || !id) {
    return undefined;
  }

  const key = keyOf(chatJid, id);
  const entry = cache.get(key);

  if (!entry) {
    return undefined;
  }

  if (Date.now() - entry.ts > VIEW_ONCE_TTL_MS) {
    cache.delete(key);
    return undefined;
  }

  return entry;
}

/**
 * @param {{ chatJid?: string, id?: string, type: string, content?: object, messageKey?: object }} params
 * type é a chave do proto, ex.: "imageMessage".
 */
export function rememberViewOnceMessage({ chatJid, id, type, content, messageKey }) {
  const hasContent =
    type === "extendedTextMessage"
      ? typeof content?.text === "string" && content.text.length > 0
      : hasUsableMediaKey(content);

  if (!chatJid || !id || !hasContent) {
    return;
  }

  const key = keyOf(chatJid, id);
  const previous = cache.get(key);

  // Reentrega da Baileys chega sem URL. Não troca o objeto que o reupload
  // já preencheu, nem o que ele ainda vai preencher.
  if (
    previous?.type === type &&
    type !== "extendedTextMessage" &&
    !hasMediaLocation(content) &&
    (hasMediaLocation(previous.content) || previous.pending)
  ) {
    return;
  }

  cache.set(key, {
    type,
    content,
    messageKey: messageKey || previous?.messageKey,
    pending: previous?.pending,
    ts: Date.now(),
  });
  prune();
}

/** Promise do reupload da mídia. O download espera ela antes de desistir. */
export function attachViewOncePending({ chatJid, id, pending }) {
  const key = keyOf(chatJid, id);
  const entry = cache.get(key);

  if (!entry || !pending) {
    return;
  }

  const tracked = pending.finally(() => {
    const current = cache.get(key);

    if (current?.pending === tracked) {
      current.pending = undefined;
    }
  });

  entry.pending = tracked;
}

/**
 * Só devolve o conteúdo se o id foi visto NESTE chat e é do tipo pedido: o
 * stanzaId do quote é fornecido pelo cliente e pode apontar para outro grupo.
 */
export function getViewOnceMessage({ chatJid, id, type }) {
  const entry = readValidEntry(chatJid, id);

  return entry?.type === type ? entry.content : undefined;
}

/** Igual a getViewOnceMessage, depois do reupload em andamento terminar. */
export async function getReadyViewOnceMessage({ chatJid, id, type }) {
  const pending = readValidEntry(chatJid, id)?.pending;

  if (pending) {
    await pending.catch(() => {});
  }

  return getViewOnceMessage({ chatJid, id, type });
}

export function getViewOnceMessageKey({ chatJid, id, type }) {
  const entry = readValidEntry(chatJid, id);

  return entry?.type === type ? entry.messageKey : undefined;
}

/**
 * Apenas para testes: limpa o cache.
 */
export function __clearViewOnceCache() {
  cache.clear();
}
