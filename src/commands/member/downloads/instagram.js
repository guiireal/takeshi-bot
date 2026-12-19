import { PREFIX } from "../../../config.js";
import { InvalidParameterError, WarningError } from "../../../errors/index.js";
import { download } from "../../../services/spider-x-api.js";
import { errorLog } from "../../../utils/logger.js";

function isInstagramImage(data) {
  if (data.media_type === "image") {
    return true;
  }

  if (data.media_type === "video") {
    return false;
  }

  return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(String(data.url || ""));
}

export default {
  name: "instagram",
  description: "Faço o download de fotos, vídeos e reels do Instagram",
  commands: ["instagram", "ig", "inst", "insta"],
  usage: `${PREFIX}instagram https://www.instagram.com/reel/DTNwF0dDj1z`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({
    sendImageFromURL,
    sendVideoFromURL,
    fullArgs,
    sendWaitReact,
    sendSuccessReact,
    sendErrorReply,
  }) => {
    if (!fullArgs.length) {
      throw new InvalidParameterError(
        "Você precisa enviar uma URL do Instagram!",
      );
    }

    await sendWaitReact();

    if (!fullArgs.includes("instagram.com")) {
      throw new WarningError("O link não é do Instagram!");
    }

    try {
      const data = await download("instagram", fullArgs);

      if (!data || !data.url) {
        await sendErrorReply("Nenhum resultado encontrado!");
        return;
      }

      await sendSuccessReact();

      if (isInstagramImage(data)) {
        await sendImageFromURL(data.url);
        return;
      }

      await sendVideoFromURL(data.url);
    } catch (error) {
      errorLog(JSON.stringify(error, null, 2));
      await sendErrorReply(error.message);
    }
  },
};
