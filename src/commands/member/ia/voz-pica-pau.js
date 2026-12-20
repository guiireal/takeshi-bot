import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-pica-pau",
  description: "Gera um áudio com a voz de IA do Pica-pau (até 512 caracteres).",
  commands: ["vozpicapau", "picapauvoz", "voicepicapau", "picapauvoice"],
  usage: `${PREFIX}vozpicapau <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozpicapau Bom dia, pessoal!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "pica-pau");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
