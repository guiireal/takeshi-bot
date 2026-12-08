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
import {
  attachViewOncePending,
  hasMediaLocation,
  hasUsableMediaKey,
  rememberViewOnceMessage,
  viewOnceFromEvent,
} from "./utils/viewOnceCache.js";

function captureViewOnce(socket, event) {
  const found = viewOnceFromEvent(event);

  if (!found) {
    // A Baileys só marca key.isViewOnce e não entrega o corpo. O celular
    // ainda tem a mídia: pede o reenvio para o cache do revelar.
    if (event.key?.isViewOnce && typeof socket?.requestPlaceholderResend === "function") {
      socket.requestPlaceholderResend(event.key, { key: event.key }).catch((error) => {
        errorLog(`[VISU-UNICA] pedido de reenvio falhou: ${error.message}`);
      });
    }

    return;
  }

  const { type, content } = found;

  rememberViewOnceMessage({
    chatJid: event.key?.remoteJid,
    id: event.key?.id,
    type,
    content,
    messageKey: event.key,
  });
  infoLog(
    `[VISU-UNICA] recebida tipo=${type} mediaKey=${content.mediaKey ? "sim" : "nao"} directPath=${content.directPath ? "sim" : "nao"} url=${content.url ? "sim" : "nao"} chat=${event.key?.remoteJid}`,
  );

  if (
    type === "extendedTextMessage" ||
    hasMediaLocation(content) ||
    !hasUsableMediaKey(content) ||
    typeof socket?.updateMediaMessage !== "function"
  ) {
    return;
  }

  const pending = socket
    .updateMediaMessage({ key: event.key, message: event.message })
    .then(() => {
      infoLog(
        `[VISU-UNICA] mídia recuperada tipo=${type} directPath=${content.directPath ? "sim" : "nao"}`,
      );
    })
    .catch((error) => {
      errorLog(`[VISU-UNICA] não consegui recuperar a mídia: ${error.message}`);
    });

  attachViewOncePending({
    chatJid: event.key?.remoteJid,
    id: event.key?.id,
    pending,
  });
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
      captureViewOnce(socket, event);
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
