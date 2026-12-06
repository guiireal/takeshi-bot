import { PREFIX } from "../../../config.js";
import { hyImageV35 } from "../../../services/spider-x-api.js";

export default {
  name: "hy-image",
  description: "Cria uma imagem em 1K usando a IA Tencent Hy Image 3.5",
  commands: ["hyimage", "hyimage35", "tencent"],
  usage: `${PREFIX}hyimage descrição`,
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

    const data = await hyImageV35(fullArgs);

    if (!data?.image) {
      return sendWarningReply(
        "Não foi possível gerar a imagem! Tente novamente mais tarde.",
      );
    }

    await sendSuccessReact();
    await sendImageFromURL(data.image);
  },
};
