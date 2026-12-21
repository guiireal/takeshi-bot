import fs from "node:fs/promises";
import path from "node:path";
import { PREFIX, TEMP_DIR } from "../../config.js";
import { InvalidParameterError, WarningError } from "../../errors/index.js";
import { downloadBufferFromURL } from "../../services/download.js";
import { Ffmpeg } from "../../services/ffmpeg.js";
import { toGif } from "../../services/spider-x-api.js";
import {
  downloadAudioStickerAudio,
  getQuotedAudioSticker,
} from "../../utils/audioSticker.js";
import { getRandomName, removeFileIfExists } from "../../utils/index.js";

export default {
  name: "to-gif-audio",
  description: "Transformo figurinhas com áudio em vídeo MP4 com som",
  commands: ["togifaudio"],
  usage: `${PREFIX}togifaudio (marque a figurinha com áudio)`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({
    isSticker,
    downloadSticker,
    webMessage,
    remoteJid,
    socket,
    sendWaitReact,
    sendSuccessReact,
    sendVideoFromBuffer,
  }) => {
    if (!isSticker) {
      throw new InvalidParameterError("Você precisa enviar uma figurinha!");
    }

    // A citação costuma perder o campo de áudio da figurinha; o cache guarda
    // o som original pelo id quando a figurinha chega no bot.
    const audio = getQuotedAudioSticker(webMessage, remoteJid);

    if (!audio) {
      throw new InvalidParameterError("Essa figurinha não tem áudio!");
    }

    await sendWaitReact();

    const ffmpeg = new Ffmpeg();
    let stickerPath;
    let gifPath;
    let audioPath;
    let outputPath;

    try {
      stickerPath = await downloadSticker(webMessage, getRandomName());

      if (!stickerPath) {
        throw new WarningError("Não consegui baixar a figurinha!");
      }

      const stickerBuffer = await fs.readFile(stickerPath);
      const gifUrl = await toGif(stickerBuffer);

      if (!gifUrl) {
        throw new WarningError("A Spider X API não devolveu o GIF!");
      }

      const gifBuffer = await downloadBufferFromURL(gifUrl, {
        errorMessage: "Não consegui baixar o GIF gerado pela Spider X API",
      });
      const audioBuffer = await downloadAudioStickerAudio(audio, socket);

      gifPath = path.resolve(TEMP_DIR, getRandomName("gif"));
      audioPath = path.resolve(TEMP_DIR, getRandomName("ogg"));
      await Promise.all([
        fs.writeFile(gifPath, gifBuffer),
        fs.writeFile(audioPath, audioBuffer),
      ]);

      outputPath = await ffmpeg.mergeGifWithAudio(gifPath, audioPath);
      const gifWithAudio = await fs.readFile(outputPath);

      await sendSuccessReact();
      // Vídeo MP4 comum (sem gifPlayback): como GIF, o WhatsApp silencia o áudio.
      await sendVideoFromBuffer(gifWithAudio, "Aqui está seu vídeo com áudio!");
    } finally {
      removeFileIfExists(stickerPath);
      removeFileIfExists(gifPath);
      removeFileIfExists(audioPath);
      removeFileIfExists(outputPath);
    }
  },
};
