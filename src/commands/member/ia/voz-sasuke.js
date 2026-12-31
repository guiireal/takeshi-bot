import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-sasuke",
  description: "Gera um áudio com a voz de IA do Sasuke (até 512 caracteres).",
  commands: ["vozsasuke", "sasukevoz", "voicesasuke", "sasukevoice"],
  usage: `${PREFIX}vozsasuke <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozsasuke Oi, eu sou o Sasuke!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "sasuke");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
