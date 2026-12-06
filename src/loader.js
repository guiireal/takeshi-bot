/**
 * Este script é responsável
 * por carregar os eventos
 * que serão escutados pelo
 * socket da Baileys.
 *
 * @author Dev Gui
 */
import {
  isJidBroadcast,
  isJidNewsletter,
  isJidStatusBroadcast,
} from "baileys";
import { customMiddleware } from "./middlewares/customMiddleware.js";
import { onCall } from "./middlewares/onCall.js";
import { onGroupParticipantsUpdate } from "./middlewares/onGroupParticipantsUpdate.js";
import { onMessage } from "./middlewares/onMessage.js";
import { badMacHandler } from "./utils/badMacHandler.js";
import { errorLog, infoLog } from "./utils/logger.js";
import { rememberAudioSticker } from "./utils/audioSticker.js";
import { resolveStealthRetry } from "./utils/stealthRetry.js";
import { rememberViewOnceMessage } from "./utils/viewOnceCache.js";

function logViewOnceProbe(event) {
  const message = event.message;
  const wrapped =
    message?.viewOnceMessage?.message ||
    message?.viewOnceMessageV2?.message ||
    message?.viewOnceMessageV2Extension?.message;
  const content = wrapped ?? message;
  const type = [
    "imageMessage",
    "videoMessage",
    "audioMessage",
    "extendedTextMessage",
  ].find((key) => content?.[key]);

  if (!type || !(wrapped || content[type].viewOnce)) {
    return;
  }

  const originalContent = content[type];
  rememberViewOnceMessage({
    chatJid: event.key?.remoteJid,
    id: event.key?.id,
    type,
    content: originalContent,
  });
  infoLog(
    `[VISU-UNICA] recebida tipo=${type} mediaKey=${originalContent.mediaKey ? "sim" : "nao"} directPath=${originalContent.directPath ? "sim" : "nao"} chat=${event.key?.remoteJid}`,
  );
}

export function load(socket) {
  const safeEventHandler = async (callback, eventName) => {
    try {
      await callback();
    } catch (error) {
      if (badMacHandler.handleError(error, eventName)) {
        return;
      }
      errorLog(`Erro ao processar evento ${eventName}: ${error.message}`);
      if (error.stack) {
        errorLog(`Stack trace: ${error.stack}`);
      }
    }
  };

  socket.ev.on("messages.upsert", ({ messages }) => {
    for (const event of messages || []) {
      // A zapo ignorava a mensagem do próprio bot, status, broadcast e newsletter.
      if (event.key?.fromMe) {
        continue;
      }

      const jid = event.key?.remoteJid ?? "";

      if (
        isJidBroadcast(jid) ||
        isJidStatusBroadcast(jid) ||
        isJidNewsletter(jid)
      ) {
        continue;
      }

      const startProcess = Date.now();

      resolveStealthRetry(event);
      logViewOnceProbe(event);
      rememberAudioSticker(event.key?.remoteJid, event.key?.id, event.message);

      safeEventHandler(
        () => onMessage({ socket, event, startProcess }),
        "message",
      );
    }
  });

  socket.ev.on("call", (calls) => {
    safeEventHandler(() => onCall({ socket, calls }), "call");
  });

  socket.ev.on("group-participants.update", (event) => {
    if (event.action !== "add" && event.action !== "remove") {
      return;
    }

    for (const participant of event.participants || []) {
      const jid = participant?.id || participant;

      safeEventHandler(async () => {
        await customMiddleware({
          socket,
          webMessage: null,
          type: "participant",
          action: event.action,
          data: jid,
          commonFunctions: null,
        });

        await onGroupParticipantsUpdate({
          data: jid,
          remoteJid: event.id,
          socket,
          action: event.action,
        });
      }, "group");
    }
  });

  process.on("uncaughtException", (error) => {
    if (badMacHandler.handleError(error, "uncaughtException")) {
      return;
    }
    errorLog(`Erro não capturado: ${error.message}`);
  });

  process.on("unhandledRejection", (reason) => {
    if (badMacHandler.handleError(reason, "unhandledRejection")) {
      return;
    }
    errorLog(`Promessa rejeitada não tratada: ${reason}`);
  });
}
