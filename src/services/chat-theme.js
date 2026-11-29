/**
 * Tema do chat de grupo (protocolMessage CHAT_THEME_SETTING).
 *
 * Base da implementação: Alves io (Dev), feita para a Baileys.
 * Adaptado para a zapo-js por Dev Gui.
 *
 * @author Dev Gui
 */
import crypto from "node:crypto";
import { proto, writeRandomPadMax16 } from "zapo-js";
import { parseMediaConnResponse } from "zapo-js/media";
import { buildIqNode } from "zapo-js/transport";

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
 * Normaliza o nome do tema (sem diferenciar maiúsculas, espaço vira hífen)
 * ou aceita cor em hex/ARGB (#RRGGBB ou #AARRGGBB).
 * @returns {string|null}
 */
export function resolveChatTheme(input) {
  const value = String(input || "").trim();

  if (/^#?([0-9a-f]{6}|[0-9a-f]{8})$/i.test(value)) {
    return value.startsWith("#") ? value.toUpperCase() : `#${value.toUpperCase()}`;
  }

  const normalized = value.replace(/\s+/g, "-").toLowerCase();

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

async function uploadWallpaper(client, imageBuffer) {
  const encrypted = encryptWallpaper(imageBuffer);

  const mediaConn = parseMediaConnResponse(
    await client.lowlevel.query(
      buildIqNode("set", "s.whatsapp.net", "w:m", [{ tag: "media_conn", attrs: {} }]),
    ),
    Date.now(),
  );

  const host =
    mediaConn.hosts.find((item) => !item.isFallback)?.hostname ??
    mediaConn.hosts[0].hostname;
  const token = encrypted.fileEncSha256.toString("base64url");
  const url = `https://${host}${WALLPAPER_UPLOAD_PATH}/${token}?auth=${encodeURIComponent(
    mediaConn.auth,
  )}&token=${encodeURIComponent(token)}`;

  const response = await client.mediaTransfer.uploadStream({
    url,
    method: "POST",
    body: encrypted.body,
    contentLength: encrypted.body.length,
    contentType: "application/octet-stream",
  });

  const responseBody = await client.mediaTransfer.readResponseBytes(response);

  if (response.status < 200 || response.status >= 300) {
    throw new Error(`Falha no upload da imagem de fundo (status ${response.status}).`);
  }

  const { direct_path: directPath } = JSON.parse(Buffer.from(responseBody).toString("utf8"));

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
 * @param {{ client: import("zapo-js").WaClient, groupJid: string, theme?: string|null, imageBuffer?: Buffer|null }} params
 */
export async function setGroupChatTheme({ client, groupJid, theme, imageBuffer }) {
  const customImage = imageBuffer ? await uploadWallpaper(client, imageBuffer) : null;
  const message = buildChatThemeMessage({ theme, customImage });
  const dispatch = client.deps.messageDispatch;

  // A zapo deriva type/mediatype/decrypt-fail do conteúdo e não conhece o tema do chat,
  // por isso publicamos o envelope pelo caminho de sender key do grupo com esses atributos.
  return dispatch.publishGroupSenderKeyMessage(groupJid, {
    message,
    plaintext: await writeRandomPadMax16(proto.Message.encode(message).finish()),
    type: "media",
    mediatype: "chat_theme",
    decryptFail: "hide",
    sendOptions: await dispatch.withResolvedMessageId({}),
  });
}
