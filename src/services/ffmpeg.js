/**
 * Serviços de processamento de imagens usando ffmpeg.
 *
 * @author MRX
 */
import { exec, execFile } from "child_process";
import fs from "node:fs";
import path from "node:path";
import { promisify } from "node:util";
import webp from "node-webpmux";
import { TEMP_DIR } from "../config.js";
import { getRandomNumber, removeFileIfExists } from "../utils/index.js";
import { errorLog } from "../utils/logger.js";

const runFile = promisify(execFile);

class Ffmpeg {
  constructor() {
    this.tempDir = TEMP_DIR;
  }

  async _executeCommand(command) {
    return new Promise((resolve, reject) => {
      exec(command, (error, stdout, stderr) => {
        if (error) {
          errorLog(`Command error: ${stderr}`);
          return reject(error);
        }
        resolve(stdout);
      });
    });
  }

  async _createTempFilePath(extension = "png") {
    return path.join(
      this.tempDir,
      `${getRandomNumber(10_000, 99_999)}.${extension}`
    );
  }

  async _extractFirstAnimatedWebpFrame(inputPath) {
    try {
      const image = new webp.Image();
      await image.load(inputPath);

      if (!image.frames?.length) {
        return null;
      }

      const [firstFrame] = await image.demux({ buffers: true, frame: 0 });
      const framePath = await this._createTempFilePath("webp");

      await fs.promises.writeFile(framePath, firstFrame);
      return framePath;
    } catch {
      return null;
    }
  }

  async applyBlur(inputPath, intensity = "7:5") {
    const outputPath = await this._createTempFilePath();
    const command = `ffmpeg -i ${inputPath} -vf boxblur=${intensity} ${outputPath}`;
    await this._executeCommand(command);
    return outputPath;
  }

  async convertToGrayscale(inputPath) {
    const outputPath = await this._createTempFilePath();
    const command = `ffmpeg -i ${inputPath} -vf format=gray ${outputPath}`;
    await this._executeCommand(command);
    return outputPath;
  }

  async mirrorImage(inputPath) {
    const outputPath = await this._createTempFilePath();
    const command = `ffmpeg -i ${inputPath} -vf hflip ${outputPath}`;
    await this._executeCommand(command);
    return outputPath;
  }

  async adjustContrast(inputPath, contrast = 1.2) {
    const outputPath = await this._createTempFilePath();
    const command = `ffmpeg -i ${inputPath} -vf eq=contrast=${contrast} ${outputPath}`;
    await this._executeCommand(command);
    return outputPath;
  }

  async applyPixelation(inputPath) {
    const outputPath = await this._createTempFilePath();
    const command = `ffmpeg -i ${inputPath} -vf 'scale=iw/6:ih/6, scale=iw*10:ih*10:flags=neighbor' ${outputPath}`;
    await this._executeCommand(command);
    return outputPath;
  }

  async convertStickerToImage(inputPath) {
    const outputPath = await this._createTempFilePath();
    const extractedFramePath = await this._extractFirstAnimatedWebpFrame(inputPath);
    const sourcePath = extractedFramePath || inputPath;

    try {
      const command = `ffmpeg -y -i "${sourcePath}" "${outputPath}"`;
      await this._executeCommand(command);
      return outputPath;
    } finally {
      if (extractedFramePath) {
        removeFileIfExists(extractedFramePath);
      }
    }
  }

  async convertGifToMp4(inputPath) {
    const outputPath = await this._createTempFilePath("mp4");
    const command = `ffmpeg -y -i "${inputPath}" -movflags faststart -pix_fmt yuv420p -vf "scale=trunc(iw/2)*2:trunc(ih/2)*2" -c:v libx264 -an "${outputPath}"`;
    await this._executeCommand(command);
    return outputPath;
  }

  async _probeDuration(filePath) {
    try {
      const { stdout } = await runFile(
        "ffprobe",
        [
          "-v", "error",
          "-show_entries", "format=duration",
          "-of", "default=noprint_wrappers=1:nokey=1",
          filePath,
        ],
        { windowsHide: true, timeout: 10_000 },
      );
      const duration = Number.parseFloat(stdout.trim());

      return Number.isFinite(duration) && duration > 0 ? duration : null;
    } catch {
      return null;
    }
  }

  async mergeGifWithAudio(gifPath, audioPath) {
    const outputPath = await this._createTempFilePath("mp4");
    const audioDuration = await this._probeDuration(audioPath);

    try {
      // O visual repete até o áudio terminar: assim uma figurinha estática também
      // vira um vídeo com a duração inteira da música.
      await runFile(
        "ffmpeg",
        [
          "-y",
          "-stream_loop", "-1",
          "-i", gifPath,
          "-i", audioPath,
          "-map", "0:v:0",
          "-map", "1:a:0",
          "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,fps=15",
          "-c:v", "libx264",
          "-preset", "veryfast",
          "-crf", "23",
          "-pix_fmt", "yuv420p",
          "-c:a", "aac",
          "-b:a", "128k",
          "-shortest",
          // O -shortest sozinho varia entre versões do ffmpeg com o GIF repetido;
          // limitar à duração do áudio mantém vídeo e som terminando juntos.
          ...(audioDuration ? ["-t", audioDuration.toFixed(3)] : []),
          "-movflags", "+faststart",
          outputPath,
        ],
        { windowsHide: true, timeout: 120_000, maxBuffer: 16 * 1024 * 1024 },
      );
      return outputPath;
    } catch (error) {
      removeFileIfExists(outputPath);
      throw error;
    }
  }

  async cleanup(filePath) {
    removeFileIfExists(filePath);
  }
}

export { Ffmpeg };
