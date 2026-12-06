import { PREFIX } from "../../../config.js";
import { recraftV41FlashV2 } from "../../../services/spider-x-api.js";

export default {
  name: "recraft-v2",
  description: "Cria uma imagem usando a IA Recraft V4.1 Flash V2",
  commands: ["recraftv2", "recraftv41flashv2"],
  usage: `${PREFIX}recraftv2 descrição`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({
    args,
    sendWaitReply,
    sendWarningReply,
    sendImageFromURL,
    sendSuccessReact,
    fullArgs,
  }) => {
    if (!args[0]) {
      return sendWarningReply(
        "Você precisa fornecer uma descrição para a imagem.",
      );
    }

    await sendWaitReply("gerando imagem...");

    const data = await recraftV41FlashV2(fullArgs);

    if (!data?.image) {
      return sendWarningReply(
        "Não foi possível gerar a imagem! Tente novamente mais tarde.",
      );
    }

    await sendSuccessReact();
    await sendImageFromURL(data.image);
  },
};
