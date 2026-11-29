import { PREFIX } from "../../config.js";
import { InvalidParameterError, WarningError } from "../../errors/index.js";
import {
  CHAT_THEMES,
  resolveChatTheme,
  setGroupChatTheme,
} from "../../services/chat-theme.js";
import { downloadAIImageData } from "../../utils/aiImage.js";

const THEME_LIST = CHAT_THEMES.map((theme) => `▢ • ${theme}`).join("\n");

export default {
  name: "tema",
  description:
    "Muda o tema do chat do grupo, com imagem de fundo opcional. (base: Alves io)",
  commands: ["tema", "temachat", "chattheme"],
  usage: `${PREFIX}tema Royal-Blue (ou envie/responda uma imagem)

Temas: ${CHAT_THEMES.join(", ")}.
Quase todos também têm a versão @Tonal (ex.: Pink@Tonal).
Também aceita cor em hex/ARGB: #RRGGBB ou #AARRGGBB.`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({
    fullArgs,
    isGroup,
    isImage,
    webMessage,
    socket,
    remoteJid,
    downloadImage,
    sendWaitReact,
    sendSuccessReply,
  }) => {
    if (!isGroup) {
      throw new WarningError("Esse comando só pode ser usado em grupos.");
    }

    const input = fullArgs.trim();

    if (!input && !isImage) {
      throw new InvalidParameterError(
        `Informe o tema ou envie/responda uma imagem.\n\nExemplo: ${PREFIX}tema Royal-Blue\n\n*Temas*\n${THEME_LIST}\n\nQuase todos também têm a versão @Tonal (ex.: Pink@Tonal) e você pode usar uma cor em hex (#RRGGBB ou #AARRGGBB).`,
      );
    }

    const theme = input ? resolveChatTheme(input) : null;

    if (input && !theme) {
      throw new InvalidParameterError(
        `Tema "${input}" não encontrado.\n\n*Temas*\n${THEME_LIST}\n\nQuase todos também têm a versão @Tonal (ex.: Pink@Tonal) e você pode usar uma cor em hex (#RRGGBB ou #AARRGGBB).`,
      );
    }

    await sendWaitReact();

    const image = isImage
      ? await downloadAIImageData({ downloadImage, webMessage })
      : null;

    await setGroupChatTheme({
      client: socket.client,
      groupJid: remoteJid,
      theme,
      imageBuffer: image?.buffer ?? null,
    });

    await sendSuccessReply(
      image
        ? theme
          ? `Tema ${theme} com imagem de fundo aplicado.`
          : "Imagem de fundo aplicada."
        : `Tema ${theme} aplicado.`,
    );
  },
};
