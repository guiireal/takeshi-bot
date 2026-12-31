import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-creuza",
  description: "Gera um áudio com a voz de IA da Creuza (Juliana Paes) (até 512 caracteres).",
  commands: ["vozcreuza", "creuzavoz", "voicecreuza", "creuzavoice"],
  usage: `${PREFIX}vozcreuza <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozcreuza Olá, tudo bem?`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "creuza");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
