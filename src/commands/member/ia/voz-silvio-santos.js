import { PREFIX } from "../../../config.js";
import { InvalidParameterError } from "../../../errors/index.js";
import { specialTts } from "../../../services/spider-x-api.js";

export default {
  name: "voz-silvio-santos",
  description: "Gera um áudio com a voz de IA do Silvio Santos (até 512 caracteres).",
  commands: ["vozsilviosantos", "silviosantosvoz", "voicesilviosantos", "silviosantosvoice"],
  usage: `${PREFIX}vozsilviosantos <texto>`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ fullArgs, sendWaitReply, sendSuccessReact, sendAudioFromURL }) => {
    const text = fullArgs.trim();

    if (!text) {
      throw new InvalidParameterError(`Informe o texto. Exemplo: ${PREFIX}vozsilviosantos Bom dia, pessoal!`);
    }

    await sendWaitReply("Gerando áudio...");
    const audioUrl = await specialTts(text, "silvio-santos");
    await sendAudioFromURL(audioUrl, true);
    await sendSuccessReact();
  },
};
