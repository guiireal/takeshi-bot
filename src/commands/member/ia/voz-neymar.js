import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-neymar",
  description: "Gera um áudio com a voz de IA do Neymar (até 512 caracteres).",
  commands: ["vozneymar", "neymarvoz", "voiceneymar", "neymarvoice"],
  usage: `${PREFIX}vozneymar <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozneymar Bom dia, pessoal!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "neymar");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
