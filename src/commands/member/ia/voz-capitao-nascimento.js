import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-capitao-nascimento",
  description: "Gera um áudio com a voz de IA do Capitão Nascimento (até 512 caracteres).",
  commands: ["vozcapitao", "capitaovoz", "voicecapitao", "capitaovoice", "vozcapitaonascimento"],
  usage: `${PREFIX}vozcapitao <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozcapitao Pede pra sair!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "capitao-nascimento");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
