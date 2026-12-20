import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-bob-esponja",
  description: "Gera um áudio com a voz de IA do Bob Esponja (até 512 caracteres).",
  commands: ["vozbobesponja", "bobesponjavoz", "voicebobesponja", "bobesponjavoice"],
  usage: `${PREFIX}vozbobesponja <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozbobesponja Bom dia, pessoal!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "bob-esponja");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
