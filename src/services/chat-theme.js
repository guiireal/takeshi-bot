/**
 * Tema do chat de grupo, enviado pelo `chatTheme` nativo da Baileys (7.4.0+).
 *
 * Base da implementação: Alves io (Dev).
 *
 * @author Dev Gui
 */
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

/**
 * @param {{ socket: import("baileys").WASocket, groupJid: string, theme?: string|null, imageBuffer?: Buffer|null }} params
 */
export async function setGroupChatTheme({
  socket,
  groupJid,
  theme,
  imageBuffer,
}) {
  await socket.sendMessage(groupJid, {
    chatTheme: {
      ...(theme ? { colorScheme: theme } : {}),
      wallpaper: imageBuffer
        ? { type: "custom", image: imageBuffer }
        : { type: "default", doodle: true },
    },
  });
}
