/**
 * Tema do chat de grupo (protocolMessage CHAT_THEME_SETTING).
 *
 * Base da implementação: Alves io (Dev), feita para a Baileys.
 * Adaptado por Dev Gui. Correção do envio (ack do servidor, formatos alternativos): Shiiro.
 *
 * @author Dev Gui
 */
import crypto from "node:crypto";
import { proto } from "baileys";

const WALLPAPER_UPLOAD_PATH = "/mms/chat-wallpaper-image";
const WALLPAPER_HKDF_INFO = "WhatsApp Chat Wallpaper Keys";

export const CHAT_THEMES = [
  "Brown",
  "Charcoal-Green",
  "Cream",
  "Dark-Cerulean",
  "Default",
  "Default-Blue@Minimal",
  "Default-Mono@Minimal",
  "Dune-Mono",
  "Emerald",
  "Lemon",
  "Lime",
  "Merino-Teal",
  "Pearl-Indigo",
  "Pearl-Indigo@Minimal",
  "Persian-Plum",
  "Pink",
  "Red",
  "Royal-Blue",
  "Sky-Blue@Minimal",
  "Sunrise-Orange",
  "Sunset-Orange",
  "Tyrian-Purple",
  "Warm-Yellow",
  "WhatsApp-Green",
];

const TONAL_THEMES = CHAT_THEMES.filter(
  (theme) => !theme.includes("@") && !["Default", "WhatsApp-Green"].includes(theme),
).map((theme) => `${theme}@Tonal`);

const ALL_THEMES = [...CHAT_THEMES, ...TONAL_THEMES];

/**
 * Normaliza o nome do tema (sem diferenciar maiúsculas, espaço vira hífen).
 * @returns {string|null}
 */
export function resolveChatTheme(input) {
  const normalized = String(input || "").trim().replace(/\s+/g, "-").toLowerCase();

  return ALL_THEMES.find((theme) => theme.toLowerCase() === normalized) ?? null;
}

// shortcut: a zapo não tem "chat-wallpaper-image" no mapa (congelado) de HKDF, então ciframos aqui, igual ao WaMediaCrypto.encryptBytes.
export function encryptWallpaper(imageBuffer, mediaKey = crypto.randomBytes(32)) {
  const expanded = Buffer.from(
    crypto.hkdfSync("sha256", mediaKey, Buffer.alloc(0), WALLPAPER_HKDF_INFO, 80),
  );
  const iv = expanded.subarray(0, 16);
  const encKey = expanded.subarray(16, 48);
  const macKey = expanded.subarray(48, 80);

  const cipher = crypto.createCipheriv("aes-256-cbc", encKey, iv);
  const ciphertext = Buffer.concat([cipher.update(imageBuffer), cipher.final()]);
  const mac = crypto
    .createHmac("sha256", macKey)
    .update(iv)
    .update(ciphertext)
    .digest()
    .subarray(0, 10);
  const body = Buffer.concat([ciphertext, mac]);

  return {
    body,
    mediaKey,
    fileSha256: crypto.createHash("sha256").update(imageBuffer).digest(),
    fileEncSha256: crypto.createHash("sha256").update(body).digest(),
  };
}

function mediaConnHost(response) {
  const mediaConn = (response?.content || []).find(
    (node) => node?.tag === "media_conn",
  );
  const host = (mediaConn?.content || []).find((node) => node?.tag === "host");

  return {
    hostname: host?.attrs?.hostname,
    auth: mediaConn?.attrs?.auth,
  };
}

async function uploadWallpaper(socket, imageBuffer) {
  const encrypted = encryptWallpaper(imageBuffer);
  const { hostname, auth } = mediaConnHost(
    await socket.query({
      tag: "iq",
      attrs: {
        to: "s.whatsapp.net",
        type: "set",
        xmlns: "w:m",
      },
      content: [{ tag: "media_conn", attrs: {} }],
    }),
  );

  if (!hostname || !auth) {
    throw new Error("O WhatsApp não devolveu um servidor de mídia.");
  }

  const token = encrypted.fileEncSha256.toString("base64url");
  const url = `https://${hostname}${WALLPAPER_UPLOAD_PATH}/${token}?auth=${encodeURIComponent(auth)}&token=${encodeURIComponent(token)}`;
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Length": String(encrypted.body.length),
    },
    body: encrypted.body,
  });
  const responseText = await response.text();

  if (!response.ok) {
    throw new Error(
      `Falha no upload da imagem de fundo (status ${response.status}).`,
    );
  }

  const { direct_path: directPath } = JSON.parse(responseText);

  if (!directPath) {
    throw new Error("O WhatsApp não retornou o caminho da imagem de fundo.");
  }

  return {
    directPath,
    mediaKey: encrypted.mediaKey,
    fileEncSha256: encrypted.fileEncSha256,
    fileSha256: encrypted.fileSha256,
  };
}

export function buildChatThemeMessage({ theme, customImage }) {
  return {
    protocolMessage: {
      type: proto.Message.ProtocolMessage.Type.CHAT_THEME_SETTING,
      chatThemeSetting: {
        settingTimestampMs: Date.now(),
        ...(theme ? { colorSchemeId: theme } : {}),
        ...(customImage
          ? { customImage }
          : { defaultWallpaper: { isDoodleEnabled: true } }),
      },
    },
  };
}

/**
 * @param {{ socket: import("baileys").WASocket, groupJid: string, theme?: string|null, imageBuffer?: Buffer|null }} params
 */
export async function setGroupChatTheme({
  socket,
  groupJid,
  theme,
  imageBuffer,
  variant = null,
}) {
  const customImage = imageBuffer
    ? await uploadWallpaper(socket, imageBuffer)
    : null;
  // "original" (type media + mediatype chat_theme + decrypt-fail hide) é o único que o app aplica;
  // os outros ficam só para teste via flag.
  const order = THEME_VARIANTS[variant] ? [variant] : ["original"];
  const failures = [];

  // Espera o ack do servidor; se recusar, tenta o próximo formato da lista.
  for (const name of order) {
    try {
      await socket.relayMessage(
        groupJid,
        buildChatThemeMessage({ theme, customImage }),
        { awaitServerAck: true, ...THEME_VARIANTS[name] },
      );
      return { variant: name, failures };
    } catch (error) {
      const code = error?.output?.statusCode ?? error?.data?.statusCode ?? error?.message;
      failures.push(`${name}: ${code}`);
    }
  }

  throw new Error(`O WhatsApp recusou o tema (${failures.join(", ")}).`);
}

const META_NODE = {
  tag: "meta",
  attrs: { tag_reason: "user_update", appdata: "chat_theme" },
};
const ENC_OPTS = {
  additionalAttributes: { type: "media" },
  // mediatype/decrypt-fail vão no <enc> (patches/baileys+7.2.4.patch).
  encAttributes: { mediatype: "chat_theme", "decrypt-fail": "hide" },
};

// Formatos de envio; sem flag usa só o "original".
const THEME_VARIANTS = {
  simples: { additionalNodes: [META_NODE] },
  puro: {},
  original: { ...ENC_OPTS },
  padrao: { ...ENC_OPTS, additionalNodes: [META_NODE] },
};
