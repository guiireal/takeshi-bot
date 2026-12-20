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
Quase todos também têm a versão @Tonal (ex.: Pink@Tonal).`,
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

    // "--simples", "--puro", "--original" ou "--padrao" força um formato de envio; sem flag usa o "original".
    const flagRe = /(^|\s)--(simples|puro|original|padrao)\b/i;
    const variant = fullArgs.match(flagRe)?.[2]?.toLowerCase() ?? null;
    const input = fullArgs.replace(new RegExp(flagRe.source, "gi"), " ").trim();

    // O WhatsApp só aplica o tema de grupo enviado por admin.
    const bare = (jid) => String(jid || "").split("@")[0].split(":")[0];
    const botIds = [socket.user?.id, socket.user?.lid].map(bare).filter(Boolean);
    const meta = await socket.groupMetadata(remoteJid).catch(() => null);
    const botParticipant = meta?.participants?.find((p) =>
      [p.id, p.lid, p.phoneNumber, p.jid].map(bare).some((id) => id && botIds.includes(id)),
    );
    if (meta && botParticipant && !botParticipant.admin) {
      throw new WarningError("O bot precisa ser admin do grupo para mudar o tema.");
    }

    if (!input && !isImage) {
      throw new InvalidParameterError(
        `Informe o tema ou envie/responda uma imagem.\n\nExemplo: ${PREFIX}tema Royal-Blue\n\n*Temas*\n${THEME_LIST}\n\nQuase todos também têm a versão @Tonal (ex.: Pink@Tonal).`,
      );
    }

    const theme = input ? resolveChatTheme(input) : null;

    if (input && !theme) {
      throw new InvalidParameterError(
        `Tema "${input}" não encontrado.\n\n*Temas*\n${THEME_LIST}\n\nQuase todos também têm a versão @Tonal (ex.: Pink@Tonal).`,
      );
    }

    await sendWaitReact();

    const image = isImage
      ? await downloadAIImageData({ downloadImage, webMessage })
      : null;

    let result;
    try {
      result = await setGroupChatTheme({
        socket,
        groupJid: remoteJid,
        theme,
        imageBuffer: image?.buffer ?? null,
        variant,
      });
    } catch (error) {
      throw new WarningError(error?.message || String(error));
    }

    await sendSuccessReply(
      (image
        ? theme
          ? `Tema ${theme} com imagem de fundo aplicado.`
          : "Imagem de fundo aplicada."
        : `Tema ${theme} aplicado.`) +
        (variant ? `\n\nFormato: ${result.variant}` : ""),
    );
  },
};
