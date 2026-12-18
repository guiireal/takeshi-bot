import { jidNormalizedUser } from "baileys";
import { PREFIX } from "../../../config.js";

export default {
  name: "obter-nome-de-usuario",
  description:
    "Exemplo de como consultar o nome de usuário (@username) do WhatsApp",
  commands: ["obternomedeusuario", "consultarusuario", "username"],
  usage: `${PREFIX}obternomedeusuario (responda alguém ou digite um @usuario)`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({
    sendReply,
    sendReact,
    socket,
    fullArgs,
    replyLid,
    userLid,
    webMessage,
  }) => {
    await sendReact("🔎");

    const searched = fullArgs.trim();

    if (searched) {
      // Do @usuario para a conta: devolve o LID, null se não existe ou keyRequired se pede a chave (PIN).
      const found = await socket.resolveUsername(searched);

      let answer = `Ninguém usa o nome de usuário *${searched}*.`;

      if (found?.keyRequired) {
        answer = `*${searched}* existe, mas a pessoa pede a chave do nome de usuário para ser encontrada.`;
      } else if (found) {
        answer = `*@${found.username}* é a conta \`${found.lid}\`.`;
      }

      await sendReply(answer);
      return;
    }

    // O WhatsApp manda o @ de quem enviou junto com a mensagem: participantUsername no grupo,
    // remoteJidUsername no privado (nas mensagens do próprio bot ali é o @ do destinatário).
    const { key } = webMessage;
    const senderUsername = replyLid
      ? undefined
      : key.participantUsername || (key.fromMe ? undefined : key.remoteJidUsername);

    // Da conta para o @usuario: aceita vários JIDs/LIDs de uma vez.
    // O bot também passa por aqui: o getUsername() da Baileys 7.2.4 falha lendo a resposta como JSON.
    const target = replyLid || userLid || key.remoteJid;
    const botJid = jidNormalizedUser(socket.user?.lid || socket.user?.id);
    const [[result], [bot]] = await Promise.all([
      senderUsername ? [{ username: senderUsername }] : socket.fetchUsernames(target),
      socket.fetchUsernames(botJid),
    ]);
    const botUsername = bot?.username;
    // null não prova que a pessoa não tem @: o WhatsApp pode simplesmente não informar.
    const show = (username) => (username ? `*@${username}*` : "o WhatsApp não informou");

    await sendReply(
      "🔎 *Nome de usuário*\n\n" +
        `${replyLid ? "Pessoa respondida" : "Você"}: ${show(result?.username)}\n` +
        `Bot: ${show(botUsername)}\n\n` +
        "*Funções usadas:*\n" +
        "• `webMessage.key.participantUsername` - @ de quem mandou a mensagem no grupo (no privado: `remoteJidUsername`)\n" +
        "• `socket.fetchUsernames(...jids)` - nome de usuário de uma ou mais contas\n" +
        "• `socket.resolveUsername(nome)` - conta (LID) por trás de um nome de usuário\n\n" +
        `💡 *Dica:* use \`${PREFIX}obternomedeusuario nome\` para procurar a conta de um nome de usuário.`,
    );
  },
};
