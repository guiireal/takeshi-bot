/**
 * Funções diversas.
 *
 * @author Dev Gui
 */
import axios from "axios";
import { execFile } from "node:child_process";
import { randomUUID } from "node:crypto";
import { promisify } from "node:util";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { pipeline } from "node:stream/promises";
import { pathToFileURL } from "node:url";
import { delay, downloadContentFromMessage } from "baileys";
import {
  getReadyViewOnceMessage,
  getViewOnceMessage,
  getViewOnceMessageKey,
  hasMediaLocation,
  hasUsableMediaKey,
  unwrapMessageContent,
} from "./viewOnceCache.js";
import { COMMANDS_DIR, PREFIX, TEMP_DIR } from "../config.js";
import { errorLog } from "./logger.js";
import { detectMimetype } from "../services/imageOptimizer.js";

const runFile = promisify(execFile);

export function question(message) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(message, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

function extractInteractiveResponseId(paramsJson) {
  if (!paramsJson) {
    return null;
  }

  try {
    const params = JSON.parse(paramsJson);

    return (
      params.id ||
      params.selectedId ||
      params.selectedRowId ||
      params.rowId ||
      params.buttonId ||
      params.button_id ||
      null
    );
  } catch {
    return null;
  }
}

export function extractDataFromMessage(webMessage) {
  const textMessage = webMessage.message?.conversation;
  const extendedTextMessage = webMessage.message?.extendedTextMessage;
  const extendedTextMessageText = extendedTextMessage?.text;
  const imageTextMessage = webMessage.message?.imageMessage?.caption;
  const videoTextMessage = webMessage.message?.videoMessage?.caption;
  const buttonsResponseMessage =
    webMessage.message?.buttonsResponseMessage?.selectedButtonId;
  const templateButtonReplyMessage =
    webMessage.message?.templateButtonReplyMessage?.selectedId;
  const listResponseMessage =
    webMessage.message?.listResponseMessage?.singleSelectReply?.selectedRowId;
  const interactiveResponseMessage =
    webMessage.message?.interactiveResponseMessage?.nativeFlowResponseMessage;
  const interactiveResponseId = extractInteractiveResponseId(
    interactiveResponseMessage?.paramsJson,
  );

  let fullMessage =
    textMessage ||
    extendedTextMessageText ||
    imageTextMessage ||
    videoTextMessage ||
    buttonsResponseMessage ||
    templateButtonReplyMessage ||
    listResponseMessage ||
    interactiveResponseId;

  if (!fullMessage) {
    fullMessage = "#auto-command";
  }

  const isReply =
    !!extendedTextMessage && !!extendedTextMessage.contextInfo?.quotedMessage;

  const replyLid =
    !!extendedTextMessage && !!extendedTextMessage.contextInfo?.participant
      ? extendedTextMessage.contextInfo.participant
      : null;

  const replyTextType1 =
    extendedTextMessage?.contextInfo?.quotedMessage?.conversation;

  const replyTextType2 =
    extendedTextMessage?.contextInfo?.quotedMessage?.extendedTextMessage?.text;

  const replyTextType3 =
    extendedTextMessage?.contextInfo?.quotedMessage?.imageMessage?.caption;

  const replyText = replyTextType1 || replyTextType2 || replyTextType3 || "";

  const userLid = webMessage?.key?.participant?.replace(
    /:[0-9][0-9]|:[0-9]/g,
    "",
  );

  const [command, ...args] = fullMessage.split(" ");
  const prefix = command.charAt(0);

  const commandWithoutPrefix = command.replace(new RegExp(`^[${PREFIX}]+`), "");

  return {
    args: splitByCharacters(args.join(" "), ["\\", "|", "/"]),
    commandName: formatCommand(commandWithoutPrefix),
    fullArgs: args.join(" "),
    fullMessage,
    isReply,
    prefix,
    remoteJid: webMessage?.key?.remoteJid,
    replyLid,
    replyText,
    userLid,
  };
}

export function splitByCharacters(str, characters) {
  characters = characters.map((char) => (char === "\\" ? "\\\\" : char));
  const regex = new RegExp(`[${characters.join("")}]`);

  return str
    .split(regex)
    .map((str) => str.trim())
    .filter(Boolean);
}

export function formatCommand(text) {
  return onlyLettersAndNumbers(
    removeAccentsAndSpecialCharacters(text.toLocaleLowerCase().trim()),
  );
}

export function isGroup(remoteJid) {
  return remoteJid.endsWith("@g.us");
}

export function onlyLettersAndNumbers(text) {
  return text.replace(/[^a-zA-Z0-9]/g, "");
}

export function removeAccentsAndSpecialCharacters(text) {
  if (!text) return "";

  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function isTrue(word) {
  if (!word) return false;

  return ["1", "ativar", "ligado", "ligar", "on", "sim", "true"].includes(
    removeAccentsAndSpecialCharacters(word.toLowerCase()),
  );
}

export function isFalse(word) {
  if (!word) return false;

  return [
    "0",
    "desativar",
    "desligado",
    "desligar",
    "off",
    "nao",
    "não",
    "false",
  ].includes(removeAccentsAndSpecialCharacters(word.toLowerCase()));
}

export function hasMessageContent(webMessage, context) {
  return !!getContent(webMessage, context);
}

export function getContent(webMessage, context) {
  const field = `${context}Message`;
  const root = unwrapMessageContent(webMessage?.message).message;
  const quoted = unwrapMessageContent(
    root?.extendedTextMessage?.contextInfo?.quotedMessage,
  ).message;

  return root?.[field] || quoted?.[field];
}

export function getExtensionFromMimeType(mimeType, fallback = "bin") {
  const normalizedMimeType = mimeType?.split(";")[0].trim().toLowerCase();

  const extensionsByMimeType = {
    "audio/aac": "aac",
    "audio/flac": "flac",
    "audio/m4a": "m4a",
    "audio/mp4": "m4a",
    "audio/mpeg": "mp3",
    "audio/ogg": "ogg",
    "audio/wav": "wav",
    "audio/x-m4a": "m4a",
    "audio/x-wav": "wav",
  };

  return extensionsByMimeType[normalizedMimeType] || fallback;
}

function quotedContextInfo(webMessage) {
  return unwrapMessageContent(webMessage?.message).message?.extendedTextMessage
    ?.contextInfo;
}

function quotedMessageKey(webMessage, contextInfo) {
  if (!contextInfo?.stanzaId) {
    return webMessage?.key;
  }

  return {
    remoteJid: contextInfo.remoteJid || webMessage?.key?.remoteJid,
    id: contextInfo.stanzaId,
    fromMe: false,
    participant: contextInfo.participant,
  };
}

// O servidor manda visualização única só como "indisponível" para sessão Web.
// O celular reenvia o corpo se a gente pedir; a resposta cai no cache.
async function recoverWithheldViewOnce(socket, webMessage, contextInfo, cachedRef) {
  if (
    !contextInfo?.stanzaId ||
    typeof socket?.requestPlaceholderResend !== "function"
  ) {
    return getViewOnceMessage(cachedRef);
  }

  const messageKey = quotedMessageKey(webMessage, contextInfo);
  const request = socket
    .requestPlaceholderResend(messageKey, { key: messageKey })
    .catch(() => {});
  const deadline = Date.now() + 12000;

  while (Date.now() < deadline) {
    const cached = getViewOnceMessage(cachedRef);

    if (cached && (hasMediaLocation(cached) || hasUsableMediaKey(cached))) {
      return cached;
    }

    await delay(200);
  }

  await request;
  return getViewOnceMessage(cachedRef);
}

export async function download(webMessage, fileName, context, extension, socket) {
  const type = `${context}Message`;
  const contextInfo = quotedContextInfo(webMessage);
  const cachedRef = {
    chatJid: webMessage?.key?.remoteJid,
    id: contextInfo?.stanzaId,
    type,
  };
  let content = getContent(webMessage, context);

  // A citação de visualização única perde a URL (e às vezes fica só com
  // mediaKey). A original guardada é a que dá para baixar.
  if (!hasMediaLocation(content) && !hasUsableMediaKey(content)) {
    const cached = await getReadyViewOnceMessage(cachedRef);

    if (cached && (hasMediaLocation(cached) || hasUsableMediaKey(cached))) {
      content = cached;
    } else {
      const recovered = await recoverWithheldViewOnce(
        socket,
        webMessage,
        contextInfo,
        cachedRef,
      );

      if (recovered) {
        content = recovered;
      }
    }
  } else if (!hasMediaLocation(content)) {
    const cached = await getReadyViewOnceMessage(cachedRef);

    if (cached && (hasMediaLocation(cached) || hasUsableMediaKey(cached))) {
      content = cached;
    }
  }

  if (!content) {
    return null;
  }

  // A Baileys não traz url/directPath na visualização única. O reupload
  // pede o caminho ao aparelho de quem enviou.
  if (
    !hasMediaLocation(content) &&
    hasUsableMediaKey(content) &&
    typeof socket?.updateMediaMessage === "function"
  ) {
    const key = getViewOnceMessageKey(cachedRef) ||
      quotedMessageKey(webMessage, contextInfo);
    const updated = await socket.updateMediaMessage({
      key,
      message: { [type]: content },
    });

    content = updated?.message?.[type] || content;
  }

  if (!hasMediaLocation(content)) {
    return null;
  }

  const fetchMedia =
    socket?.downloadContentFromMessage || downloadContentFromMessage;
  const stream = await fetchMedia(content, context);

  const filePath = path.resolve(TEMP_DIR, `${fileName}.${extension}`);

  await pipeline(stream, fs.createWriteStream(filePath));

  return filePath;
}

export function readDirectoryRecursive(dir) {
  const results = [];
  const list = fs.readdirSync(dir, { withFileTypes: true });

  for (const item of list) {
    const itemPath = path.join(dir, item.name);
    if (item.isDirectory()) {
      results.push(...readDirectoryRecursive(itemPath));
    } else if (
      !item.name.startsWith("_") &&
      (item.name.endsWith(".js") || item.name.endsWith(".ts"))
    ) {
      results.push(itemPath);
    }
  }

  return results;
}

export async function findCommandImport(commandName) {
  const command = await readCommandImports();

  let typeReturn = "";
  let targetCommandReturn = null;

  for (const [type, commands] of Object.entries(command)) {
    if (!commands.length) {
      continue;
    }

    try {
      const targetCommand = commands.find((cmd) => {
        if (!cmd?.commands || !Array.isArray(cmd.commands)) {
          errorLog(
            `Erro no comando do tipo "${type}": A propriedade "commands" precisa existir ser um ["array"] com os nomes dos comandos! Arquivo errado: ${cmd.name}.js`,
          );

          return false;
        }

        return cmd.commands
          .map((cmdName) => formatCommand(cmdName))
          .includes(commandName);
      });

      if (targetCommand) {
        typeReturn = type;
        targetCommandReturn = targetCommand;
        break;
      }
    } catch (error) {
      console.error(`Erro ao processar comandos do tipo "${type}":`, error);
    }
  }

  return {
    type: typeReturn,
    command: targetCommandReturn,
  };
}

export async function readCommandImports() {
  const subdirectories = fs
    .readdirSync(COMMANDS_DIR, { withFileTypes: true })
    .filter((directory) => directory.isDirectory())
    .map((directory) => directory.name);

  const commandImports = {};

  await Promise.all(
    subdirectories.map(async (subdir) => {
      const subdirectoryPath = path.join(COMMANDS_DIR, subdir);

      const files = await Promise.all(
        readDirectoryRecursive(subdirectoryPath).map(async (filePath) => {
          try {
            const module = await import(pathToFileURL(filePath).href);
            return module.default ?? module;
          } catch (err) {
            console.error(`Erro ao importar ${filePath}:`, err);
            return null;
          }
        }),
      );

      commandImports[subdir] = files.filter(Boolean);
    }),
  );

  return commandImports;
}

export const onlyNumbers = (text) => text.replace(/[^0-9]/g, "");

export function toUserLid(value) {
  return `${onlyNumbers(value)}@lid`;
}

export function toUserJid(value) {
  return `${onlyNumbers(value)}@s.whatsapp.net`;
}

export function getBuffer(url, options) {
  return new Promise((resolve, reject) => {
    axios({
      method: "get",
      url,
      headers: {
        DNT: 1,
        "Upgrade-Insecure-Request": 1,
        range: "bytes=0-",
      },
      ...options,
      responseType: "arraybuffer",
      proxy: options?.proxy || false,
    })
      .then((res) => {
        resolve(res.data);
      })
      .catch(reject);
  });
}

export function getRandomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function formatSecondsToMinutesAndSeconds(totalSeconds) {
  const safeSeconds = Math.max(0, Math.floor(Number(totalSeconds) || 0));
  const minutes = Math.floor(safeSeconds / 60);
  const seconds = safeSeconds % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function readMore() {
  const invisibleBreak = "\u200B".repeat(950);
  return invisibleBreak;
}

export function getRandomName(extension) {
  const fileName = `takeshi_temp_${getRandomNumber(0, 999999)}`;

  if (!extension) {
    return fileName.toString();
  }

  return `${fileName}.${extension}`;
}

export function removeFileIfExists(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
  } catch (error) {
    console.error("Erro ao remover arquivo:", error);
  }

  return false;
}

export function removeFileWithTimeout(filePath, timeout = 5000) {
  setTimeout(() => {
    removeFileIfExists(filePath);
  }, timeout);
}

export function getUserName(webMessage, userLid, fallback = "usuario") {
  return (
    webMessage?.pushName ||
    webMessage?.notifyName ||
    userLid?.replace(/@lid/, "") ||
    fallback
  );
}

export async function probeMp4Dimensions(video) {
  const videoPath = path.resolve(TEMP_DIR, `${randomUUID()}.mp4`);

  try {
    await fs.promises.writeFile(videoPath, video);
    const { stdout } = await runFile("ffprobe", [
      "-v", "error",
      "-f", "mov",
      "-select_streams", "v:0",
      "-show_entries", "stream=width,height",
      "-of", "json",
      videoPath,
    ], { timeout: 5000, windowsHide: true });
    const { width, height } = JSON.parse(stdout).streams?.[0] ?? {};

    if (
      Number.isInteger(width) && width > 0 &&
      Number.isInteger(height) && height > 0
    ) {
      return { width, height };
    }
  } catch {
    return undefined;
  } finally {
    removeFileIfExists(videoPath);
  }
}

export async function hasAudioStream(videoPath) {
  const { stdout } = await runFile("ffprobe", [
    "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=index",
    "-of", "csv=p=0", videoPath,
  ], { timeout: 5000, windowsHide: true });
  return stdout.trim().length > 0;
}

export async function getMediaDuration(filePath) {
  try {
    const { stdout } = await runFile("ffprobe", [
      "-v", "error", "-show_entries", "format=duration",
      "-of", "default=noprint_wrappers=1:nokey=1", filePath,
    ], { timeout: 10_000, windowsHide: true });
    const duration = Number.parseFloat(stdout.trim());
    return Number.isFinite(duration) && duration > 0 ? duration : null;
  } catch {
    return null;
  }
}

export async function ajustAudioByBuffer(audioBuffer, isPtt = true, maxSeconds, bitrateKbps = 48) {
  const mimetype =
    isPtt || maxSeconds ? undefined : await detectMimetype(audioBuffer);
  if (mimetype === "audio/mpeg") {
    return { audioBuffer, mimetype };
  }

  const tempPath = path.resolve(TEMP_DIR, getRandomName("bin"));
  const outputPath = path.resolve(TEMP_DIR, getRandomName(isPtt ? "ogg" : "mp3"));
  try {
    await fs.promises.writeFile(tempPath, audioBuffer);
    if (["audio/mp4", "audio/x-m4a", "video/mp4"].includes(mimetype)) {
      const { stdout } = await runFile("ffprobe", [
        "-v", "error", "-show_entries", "stream=codec_name,codec_type", "-of", "json", tempPath,
      ], { timeout: 5000, windowsHide: true }).catch(() => ({ stdout: "{}" }));
      const { streams = [] } = JSON.parse(stdout);
      if (streams.length === 1 && streams[0].codec_type === "audio" && streams[0].codec_name === "aac") {
        await fs.promises.rm(tempPath, { force: true });
        return { audioBuffer, mimetype: "audio/mp4" };
      }
    }

    await runFile("ffmpeg", [
      "-i", tempPath, "-vn",
      ...(maxSeconds ? ["-t", String(maxSeconds)] : []),
      ...(isPtt
        // Sem make_zero, fontes como HE-AAC saem com início negativo e o Android recusa o Opus (RFC 7845).
        ? ["-c:a", "libopus", "-f", "ogg", "-b:a", `${bitrateKbps}k`, "-ac", "1", "-avoid_negative_ts", "make_zero"]
        : ["-c:a", "libmp3lame", "-f", "mp3", "-ar", "44100", "-ac", "2", "-b:a", "128k"]),
      "-y", outputPath,
    ], { windowsHide: true });
    return {
      oldAudioPath: tempPath,
      audioPath: outputPath,
      audioBuffer: await fs.promises.readFile(outputPath),
      mimetype: isPtt ? "audio/ogg; codecs=opus" : "audio/mpeg",
    };
  } catch (error) {
    removeFileIfExists(tempPath);
    removeFileIfExists(outputPath);
    throw error;
  }
}

// Duração e waveform (64 barras de 0 a 100) que o iOS e o WhatsApp Web exigem na figurinha com áudio.
export async function getAudioInfo(audioBuffer) {
  const inputPath = path.resolve(TEMP_DIR, getRandomName("bin"));
  try {
    await fs.promises.writeFile(inputPath, audioBuffer);
    const { stdout } = await runFile("ffmpeg", [
      "-v", "error", "-i", inputPath, "-ac", "1", "-ar", "8000", "-f", "f32le", "-",
    ], { encoding: "buffer", maxBuffer: 64 * 1024 * 1024, windowsHide: true });
    const total = Math.floor(stdout.length / 4);
    if (!total) return {};
    const blockSize = Math.max(1, Math.floor(total / 64));
    const bars = Array.from({ length: 64 }, (_, bar) => {
      let sum = 0;
      for (let i = bar * blockSize; i < Math.min((bar + 1) * blockSize, total); i++) {
        sum += Math.abs(stdout.readFloatLE(i * 4));
      }
      return sum / blockSize;
    });
    const loudest = Math.max(...bars) || 1;
    return {
      seconds: Math.max(1, Math.round(total / 8000)),
      waveform: new Uint8Array(bars.map((value) => Math.floor((value / loudest) * 100))),
    };
  } finally {
    removeFileIfExists(inputPath);
  }
}

export async function getImageBuffer(url, options = {}) {
  try {
    const defaultOptions = {
      method: "GET",
      headers: {
        Accept: "image/*",
      },
    };

    const fetchOptions = { ...defaultOptions, ...options };

    const response = await fetch(url, fetchOptions);

    if (!response.ok) {
      throw new Error(
        `Falha ao obter imagem: ${response.status} ${response.statusText}`,
      );
    }

    const buffer = await response.arrayBuffer();

    return buffer;
  } catch (error) {
    errorLog(`Erro ao obter o buffer da imagem: ${error.message}`);
    throw error;
  }
}

export async function randomDelay() {
  const values = [1000, 2000, 3000];
  return await delay(values[getRandomNumber(0, values.length - 1)]);
}

export function isAtLeastMinutesInPast(timestamp, minimumMinutes = 5) {
  const currentTimestamp = Math.floor(Date.now() / 1000);

  const diffInSeconds = currentTimestamp - timestamp;

  const diffInMinutes = Math.floor(diffInSeconds / 60);

  return diffInMinutes >= minimumMinutes;
}

export function extractUserLid(data) {
  if (typeof data === "string") {
    try {
      const parsed = JSON.parse(data);

      if (parsed.id) {
        return parsed.id;
      }
    } catch (e) {
      return data;
    }
  }

  if (typeof data === "object" && data !== null) {
    if (data.id) {
      return data.id;
    }
  }

  return data;
}

export function hasDirectMedia(webMessage, context) {
  return (
    webMessage?.message?.[`${context}Message`] ||
    webMessage?.message?.viewOnceMessage?.message?.[`${context}Message`] ||
    webMessage?.message?.viewOnceMessageV2?.message?.[`${context}Message`]
  );
}

export const CODE_FENCE_LANGUAGES =
  "javascript|js|jsx|typescript|ts|tsx|bash|sh|shell|zsh|json|jsonc|yaml|yml|toml|xml|html|css|scss|go|golang|python|py|ruby|rb|php|java|kotlin|kt|rust|rs|c|cpp|csharp|cs|swift|dart|sql|graphql|md|markdown|diff|dockerfile|docker|powershell|ps1|cmd|bat|ini|env|text|txt|plaintext|vue|svelte|lua|r|perl|scala|nginx|makefile|proto|protobuf|nodejs|node";

export function normalizeWhatsAppCodeBlocks(text) {
  return String(text || "").replace(
    new RegExp(`\`\`\`(?:${CODE_FENCE_LANGUAGES})(?=[\\s\\r\\n]|$)`, "gi"),
    "```",
  );
}

export function removeUnsolicitedFollowUps(text) {
  const continuationPattern =
    /(?:^|\s)(?:se\s+quiser|se\s+preferir|caso\s+queira)[,:]?\s*(?:eu\s+)?(?:posso|te\s+(?:passo|envio|mostro|explico|ajudo)|lhe\s+(?:passo|envio|mostro|explico)|preparo|forneço)\b|^\s*(?:posso\s+(?:também\s+)?(?:te|lhe)\s+(?:passar|enviar|mostrar|explicar)|quer\s+que\s+eu\s+(?:te\s+)?(?:passe|envie|mostre|explique))/i;

  let insideCodeBlock = false;

  return String(text || "")
    .split(/\r?\n/)
    .map((line) => {
      if (line.trimStart().startsWith("```")) {
        insideCodeBlock = !insideCodeBlock;
        return line;
      }

      if (insideCodeBlock) return line;

      const match = line.match(continuationPattern);
      return match ? line.slice(0, match.index).trimEnd() : line;
    })
    .filter((line, index, lines) => line || lines[index - 1] || lines[index + 1])
    .join("\n")
    .trim();
}
