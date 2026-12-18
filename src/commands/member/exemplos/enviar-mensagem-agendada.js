import { delay } from "baileys";
import { BOT_EMOJI, PREFIX } from "../../../config.js";

export default {
  name: "enviar-mensagem-agendada",
  description:
    "Exemplo de como agendar (e cancelar) mensagens nativas do WhatsApp",
  commands: ["enviarmensagemagendada", "enviaragendada"],
  usage: `${PREFIX}enviarmensagemagendada`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ sendReply, sendReact, socket, remoteJid }) => {
    // Agenda antes de responder, como o /agendar: logo depois de uma resposta, o WhatsApp recusou com 400.
    await socket.sendMessage(
      remoteJid,
      { text: `${BOT_EMOJI} ⏰ Esta mensagem foi agendada 1 minuto atrás!` },
      { scheduledTimestamp: new Date(Date.now() + 60_000) },
    );

    await sendReact("⏰");

    await sendReply(
      "Agendei uma mensagem para daqui a 1 minuto. Ela aparece como agendada e o próprio WhatsApp publica na hora, mesmo se o bot estiver desligado.",
    );

    await delay(3000);

    const toCancel = await socket.sendMessage(
      remoteJid,
      { text: "Você não deveria ver esta mensagem 👀" },
      { scheduledTimestamp: new Date(Date.now() + 120_000) },
    );

    await sendReply("Agendei outra para daqui a 2 minutos e vou cancelar em seguida.");

    await delay(3000);

    await socket.unscheduleMessage(remoteJid, toCancel.key);

    await sendReply(
      "⏰ *Como agendar mensagens*\n\n" +
        "• Agendar: `socket.sendMessage(remoteJid, { text }, { scheduledTimestamp: data })`\n" +
        "• Cancelar: `socket.unscheduleMessage(remoteJid, mensagem.key)`\n\n" +
        "`scheduledTimestamp` aceita um `Date` ou segundos (unix).\n\n" +
        "*Limites:*\n" +
        "• Só texto, uma imagem ou um vídeo (sem visualização única)\n" +
        "• Só em conversas privadas e grupos\n" +
        "• O cancelamento só funciona enquanto o bot não reiniciar, porque a chave fica na memória",
    );
  },
};
