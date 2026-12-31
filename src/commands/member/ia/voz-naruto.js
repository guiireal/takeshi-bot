import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-naruto",
  description: "Gera um áudio com a voz de IA do Naruto (até 512 caracteres).",
  commands: ["voznaruto", "narutovoz", "voicenaruto", "narutovoice"],
  usage: `${PREFIX}voznaruto <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}voznaruto Oi, eu sou o Naruto!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "naruto");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
