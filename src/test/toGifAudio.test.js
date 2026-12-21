import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { after, afterEach, before, beforeEach, mock, test } from "node:test";
import { promisify } from "node:util";
import { PREFIX, TEMP_DIR } from "../config.js";
import { InvalidParameterError } from "../errors/index.js";

const runFile = promisify(execFile);
const chatJid = "togifaudio-test@g.us";
const gifUrl = "https://spider.invalid/gif-com-audio";
const toGif = mock.fn(async () => gifUrl);

mock.module("../services/spider-x-api.js", { namedExports: { toGif } });

const { default: command } = await import("../commands/member/to-gif-audio.js");
const { rememberAudioSticker } = await import("../utils/audioSticker.js");
const { hasMessageContent } = await import("../utils/index.js");
const { __clearViewOnceCache } = await import("../utils/viewOnceCache.js");

const sticker = {
  mimetype: "image/webp",
  directPath: "/sticker",
  mediaKey: new Uint8Array(32),
};
const audioMessage = {
  mimetype: "audio/ogg; codecs=opus",
  directPath: "/voice",
  mediaKey: new Uint8Array(32),
  fileLength: 1000,
};

let directory;
let stillWebp;
let animatedWebp;
let audioBuffer;
let stillGif;
let animatedGif;
let sequence = 0;
let realFetch;
let currentGif;

function ffmpeg(args) {
  return runFile("ffmpeg", ["-v", "error", "-y", ...args], { windowsHide: true });
}

function quotedCommand(stanzaId, quotedMessage) {
  return {
    key: {
      remoteJid: chatJid,
      fromMe: false,
      id: `command-${sequence++}`,
      participant: "5511999999999@lid",
    },
    pushName: "Teste",
    message: {
      extendedTextMessage: {
        text: `${PREFIX}togifaudio`,
        contextInfo: {
          stanzaId,
          participant: "5511999999999@lid",
          quotedMessage,
        },
      },
    },
  };
}

function createProps(webMessage, media = "still") {
  const suffix = sequence++;
  const inputPath = path.join(directory, `input-${suffix}.webp`);
  const events = [];
  const sent = {};

  const props = {
    isSticker: hasMessageContent(webMessage, "sticker"),
    webMessage,
    remoteJid: chatJid,
    socket: {
      downloadContentFromMessage: mock.fn(async (audio, type) => {
        assert.equal(type, "audio");
        assert.equal(audio.directPath, "/voice");
        return Readable.from([audioBuffer]);
      }),
    },
    downloadSticker: mock.fn(async (message, fileName) => {
      assert.equal(message, webMessage);
      assert.ok(fileName);
      await copyFile(
        media === "still" ? stillWebp : animatedWebp,
        inputPath,
      );
      return inputPath;
    }),
    sendWaitReact: mock.fn(async () => events.push("wait")),
    sendSuccessReact: mock.fn(async () => events.push("success")),
    sendGifFromBuffer: mock.fn(async () => {
      throw new Error("deve enviar como vídeo MP4, não como GIF");
    }),
    sendVideoFromBuffer: mock.fn(async (buffer, caption) => {
      events.push("send");
      sent.buffer = buffer;
      sent.caption = caption;
    }),
  };

  return { props, events, sent, inputPath };
}

async function probe(filePath) {
  const { stdout } = await runFile(
    "ffprobe",
    [
      "-v", "error",
      "-show_entries",
      "format=duration:stream=codec_name,codec_type,width,height,nb_frames",
      "-of", "json",
      filePath,
    ],
    { windowsHide: true },
  );
  return JSON.parse(stdout);
}

before(async () => {
  realFetch = globalThis.fetch;
  directory = await mkdtemp(path.join(tmpdir(), "takeshi-togifaudio-"));
  await mkdir(TEMP_DIR, { recursive: true });

  stillWebp = path.join(directory, "still.webp");
  animatedWebp = path.join(directory, "animated.webp");
  stillGif = path.join(directory, "still.gif");
  animatedGif = path.join(directory, "animated.gif");
  const audioPath = path.join(directory, "audio.ogg");

  await ffmpeg([
    "-f", "lavfi", "-i", "color=blue:size=64x64", "-frames:v", "1",
    stillWebp,
  ]);
  await ffmpeg([
    "-f", "lavfi", "-i", "testsrc2=size=96x64:rate=10:duration=1",
    "-c:v", "libwebp", "-loop", "0", "-an", animatedWebp,
  ]);
  await ffmpeg([
    "-f", "lavfi", "-i", "color=blue:size=64x64", "-frames:v", "1",
    stillGif,
  ]);
  await ffmpeg([
    "-f", "lavfi", "-i", "testsrc2=size=96x64:rate=10:duration=1",
    animatedGif,
  ]);
  await ffmpeg([
    "-f", "lavfi", "-i", "sine=frequency=440:duration=2",
    "-c:a", "libopus", audioPath,
  ]);

  audioBuffer = await readFile(audioPath);
});

beforeEach(() => {
  __clearViewOnceCache();
  toGif.mock.resetCalls();
  globalThis.fetch = async (url) => {
    assert.equal(String(url), gifUrl);
    return new Response(currentGif, { status: 200 });
  };
});

afterEach(() => {
  globalThis.fetch = realFetch;
});

after(async () => {
  if (directory) {
    await rm(directory, { recursive: true, force: true });
  }
});

async function assertGifWithAudio({ media = "still", quotedMessage, stanzaId }) {
  currentGif = media === "still" ? await readFile(stillGif) : await readFile(animatedGif);
  const sourceBuffer = await readFile(media === "still" ? stillWebp : animatedWebp);
  const webMessage = quotedCommand(stanzaId, quotedMessage);
  const { props, events, sent, inputPath } = createProps(webMessage, media);

  assert.equal(props.isSticker, true);
  const tempFilesBefore = new Set(await readdir(TEMP_DIR));

  await command.handle(props);

  assert.deepEqual(events, ["wait", "success", "send"]);
  assert.equal(toGif.mock.callCount(), 1);
  assert.deepEqual(toGif.mock.calls[0].arguments[0], sourceBuffer);
  assert.equal(props.socket.downloadContentFromMessage.mock.callCount(), 1);
  assert.equal(sent.caption, "Aqui está seu vídeo com áudio!");
  assert.ok(sent.buffer instanceof Uint8Array);
  assert.equal(props.sendVideoFromBuffer.mock.callCount(), 1);
  assert.equal(props.sendGifFromBuffer.mock.callCount(), 0);
  assert.equal(existsSync(inputPath), false);

  const probePath = path.join(directory, `result-${sequence++}.mp4`);
  await writeFile(probePath, sent.buffer);
  const info = await probe(probePath);
  const video = info.streams.find((stream) => stream.codec_type === "video");
  const audio = info.streams.find((stream) => stream.codec_type === "audio");

  assert.equal(video.codec_name, "h264");
  assert.equal(audio.codec_name, "aac");
  assert.equal(Number(video.width) % 2, 0);
  assert.equal(Number(video.height) % 2, 0);
  // O áudio tem 2 s; o visual (mesmo o de um único quadro) acompanha até o fim.
  assert.ok(Math.abs(Number(info.format.duration) - 2) < 0.25);
  assert.ok(Number(video.nb_frames) > 1);

  if (media === "animated") {
    const { stdout } = await runFile(
      "ffmpeg",
      ["-v", "error", "-i", probePath, "-map", "0:v:0", "-f", "framemd5", "-"],
      { windowsHide: true, maxBuffer: 16 * 1024 * 1024 },
    );
    const frames = stdout
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => line.split(",").at(-1).trim());

    assert.ok(frames.length > 1);
    assert.ok(new Set(frames).size > 1, "a animação da figurinha deve continuar");
  }

  const newTempFiles = (await readdir(TEMP_DIR)).filter(
    (file) => !tempFilesBefore.has(file),
  );
  assert.deepEqual(newTempFiles, []);
  await rm(probePath, { force: true });
}

test("converte figurinha estática com áudio usando o som guardado no cache", async () => {
  const messageId = "STATIC_AUDIO_STICKER";
  rememberAudioSticker(chatJid, messageId, {
    audioStickerMessage: {
      message: {
        stickerMessage: { ...sticker, audioMessage },
      },
    },
  });

  await assertGifWithAudio({
    media: "still",
    stanzaId: messageId,
    quotedMessage: { stickerMessage: sticker },
  });
});

test("converte figurinha animada com áudio recebida na citação pelo wrapper 134", async () => {
  await assertGifWithAudio({
    media: "animated",
    stanzaId: "ANIMATED_AUDIO_STICKER",
    quotedMessage: {
      audioStickerMessage: {
        message: {
          stickerMessage: { ...sticker, audioMessage },
        },
      },
    },
  });
});

test("recusa figurinha sem áudio sem chamar a API", async () => {
  const webMessage = quotedCommand("NO_AUDIO", {
    stickerMessage: sticker,
  });
  const { props, inputPath } = createProps(webMessage);

  await assert.rejects(
    command.handle(props),
    (error) =>
      error instanceof InvalidParameterError &&
      /não tem áudio/i.test(error.message),
  );
  assert.equal(props.isSticker, true);
  assert.equal(props.sendWaitReact.mock.callCount(), 0);
  assert.equal(props.downloadSticker.mock.callCount(), 0);
  assert.equal(toGif.mock.callCount(), 0);
  assert.equal(existsSync(inputPath), false);
});

test("recusa quando a mensagem não responde a uma figurinha", async () => {
  const webMessage = quotedCommand("NOT_A_STICKER", {
    conversation: "Oi",
  });
  const { props } = createProps(webMessage);

  await assert.rejects(
    command.handle(props),
    (error) =>
      error instanceof InvalidParameterError &&
      /figurinha/i.test(error.message),
  );
  assert.equal(props.isSticker, false);
  assert.equal(props.sendWaitReact.mock.callCount(), 0);
  assert.equal(toGif.mock.callCount(), 0);
});
