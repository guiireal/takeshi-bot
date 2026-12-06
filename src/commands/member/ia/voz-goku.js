import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-goku",
  description: "Gera um áudio com a voz de IA do Goku (até 512 caracteres).",
  commands: ["vozgoku", "gokuvoz", "voicegoku", "gokuvoice"],
  usage: `${PREFIX}vozgoku <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozgoku Oi, eu sou o Goku!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "goku");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
