import { PREFIX } from "../../../config.js";
import { InvalidParameterError, WarningError } from "../../../errors/index.js";
import { download } from "../../../services/spider-x-api.js";
import { errorLog } from "../../../utils/logger.js";

const ALBUM_SIZE = 10;

function isInstagramImage(data) {
  if (data.media_type === "image") {
    return true;
  }

  if (data.media_type === "video") {
    return false;
  }

  return /\.(jpe?g|png|webp|gif)(\?|$)/i.test(String(data.url || ""));
}

function instagramItems(data) {
  if (Array.isArray(data.items) && data.items.length > 0) {
    return data.items.filter((item) => item?.url);
  }

  return [{ url: data.url, media_type: data.media_type }];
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
    sendAlbumFromURLs,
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

      const items = instagramItems(data);
      const imageUrls = items.filter(isInstagramImage).map((item) => item.url);
      const videoUrls = items
        .filter((item) => !isInstagramImage(item))
        .map((item) => item.url);

      await sendSuccessReact();

      if (imageUrls.length > 1) {
        for (let index = 0; index < imageUrls.length; index += ALBUM_SIZE) {
          await sendAlbumFromURLs(
            imageUrls.slice(index, index + ALBUM_SIZE),
            index === 0 ? "Aqui está!" : "",
          );
        }
      } else if (imageUrls.length === 1) {
        await sendImageFromURL(imageUrls[0], "Aqui está!");
      }

      for (const videoUrl of videoUrls) {
        await sendVideoFromURL(
          videoUrl,
          imageUrls.length ? "" : "Aqui está!",
        );
      }
    } catch (error) {
      errorLog(JSON.stringify(error, null, 2));
      await sendErrorReply(error.message);
    }
  },
};
