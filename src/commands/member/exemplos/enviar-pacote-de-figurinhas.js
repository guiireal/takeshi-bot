import { delay } from "baileys";
import path from "node:path";
import { ASSETS_DIR, BOT_NAME, PREFIX } from "../../../config.js";

const PACK_DIR = path.join(ASSETS_DIR, "samples", "sticker-pack");

export default {
  name: "enviar-pacote-de-figurinhas",
  description:
    "Exemplo de como enviar um pacote de figurinhas que abre como pacote no WhatsApp",
  commands: [
    "enviarpacotedefigurinhas",
    "enviarpacotefigurinhas",
    "enviarstickerpack",
  ],
  usage: `${PREFIX}enviarpacotedefigurinhas`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ sendReply, sendReact, socket, remoteJid, webMessage }) => {
    await sendReact("📦");

    await delay(3000);

    await sendReply(
      "Vou enviar um pacote com 4 figurinhas. Quem receber pode abrir e salvar o pacote inteiro de uma vez.",
    );

    await delay(3000);

    await socket.sendMessage(
      remoteJid,
      {
        stickerPack: {
          name: `Pacote do ${BOT_NAME}`,
          publisher: BOT_NAME,
          description: "Pacote de exemplo enviado pelo Takeshi Bot",
          cover: { url: path.join(PACK_DIR, "cover.png") },
          stickers: [
            { data: { url: path.join(PACK_DIR, "sticker-1.webp") }, emojis: ["🥷"] },
            { data: { url: path.join(PACK_DIR, "sticker-2.webp") }, emojis: ["⚔️"] },
            { data: { url: path.join(PACK_DIR, "sticker-3.webp") }, emojis: ["🖤"] },
            { data: { url: path.join(PACK_DIR, "sticker-4.webp") }, emojis: ["🤖"] },
          ],
        },
      },
      { quoted: webMessage },
    );

    await delay(3000);

    await sendReply(
      "📦 *Como enviar um pacote de figurinhas*\n\n" +
        "Use `socket.sendMessage(remoteJid, { stickerPack: { ... } })` com:\n\n" +
        "• `name` e `publisher` - nome do pacote e de quem publicou (obrigatórios)\n" +
        "• `cover` - ícone do pacote, em *PNG*\n" +
        "• `stickers` - de 1 a 60 figurinhas, cada uma com `data` (WebP de até 1 MB) e `emojis` (opcional)\n" +
        "• `description` - texto do pacote (opcional)\n\n" +
        "Cada item aceita caminho (`{ url: caminho }`), link (`{ url: link }`) ou `Buffer`.\n\n" +
        "💡 *Dica:* as figurinhas precisam ser WebP. Para converter uma imagem, use o mesmo ffmpeg do comando `" +
        `${PREFIX}sticker\`. Não dá para mandar pacote em canal.`,
    );
  },
};
