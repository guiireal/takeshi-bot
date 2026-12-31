/**
 * Validador de mensagens
 *
 * @author Dev Gui
 */
import { extractMessageContent, isGroupStatusMessage } from "baileys";
import { BOT_LID, OWNER_LID } from "../config.js";
import { isGemidao } from "../services/sonik.js";
import {
  applyAntiPaymentRestriction,
  handleQuotedPaymentRestriction,
} from "../utils/antiPaymentAction.js";
import { getAudioStickerAudio } from "../utils/audioSticker.js";
import {
  readGroupRestrictions,
  readRestrictedMessageTypes,
} from "../utils/database.js";
import { hasGroupStatusMessage } from "../utils/groupStatusMessage.js";
import { hasDirectMedia } from "../utils/index.js";
import { errorLog } from "../utils/logger.js";
import { hasPaymentMessage } from "../utils/paymentMessage.js";
import { handleQuotedLinkRestriction } from "../utils/quotedLinkAction.js";
import { isAdmin } from "./index.js";

export async function messageHandler(socket, webMessage) {
  try {
    if (!webMessage?.key) {
      return;
    }

    const { remoteJid, fromMe, id: messageId } = webMessage.key;

    if (!remoteJid?.endsWith("@g.us")) {
      return;
    }

    if (fromMe) {
      return;
    }

    const userLid =
      webMessage.key?.participant || webMessage.key?.participantAlt;

    if (!userLid) {
      return;
    }

    const isBotOrOwner = userLid === OWNER_LID || userLid === BOT_LID;

    if (isBotOrOwner) {
      return;
    }

    const antiGroups = readGroupRestrictions();
    const isAntiLinkActive = !!antiGroups[remoteJid]?.["anti-link"];
    const isAntiPaymentActive = !!antiGroups[remoteJid]?.["anti-payment"];

    if (
      isAntiLinkActive &&
      (await handleQuotedLinkRestriction({ socket, remoteJid, webMessage }))
    ) {
      return;
    }

    const userIsAdmin = await isAdmin({ remoteJid, userLid, socket });

    if (userIsAdmin) {
      return;
    }

    if (isAntiPaymentActive && hasPaymentMessage(webMessage)) {
      await applyAntiPaymentRestriction({
        socket,
        remoteJid,
        userLid,
        messageKey: {
          remoteJid,
          fromMe: false,
          id: messageId,
          participant: userLid,
        },
      });

      return;
    }

    if (
      isAntiPaymentActive &&
      (await handleQuotedPaymentRestriction({ socket, remoteJid, webMessage }))
    ) {
      return;
    }

    if (
      antiGroups[remoteJid]?.["anti-status-grupo"] &&
      hasGroupStatusMessage(webMessage)
    ) {
      try {
        // Sem groupStatus o servidor aceita a exclusão, mas o status não some.
        await socket.sendMessage(
          remoteJid,
          { delete: webMessage.key },
          { groupStatus: isGroupStatusMessage(webMessage) },
        );
      } catch (error) {
        errorLog(
          `Erro ao apagar status do grupo. Verifique se eu estou como admin do grupo! Detalhes: ${error.message}`,
        );
      }

      try {
        await socket.groupParticipantsUpdate(remoteJid, [userLid], "remove");
      } catch (error) {
        errorLog(
          `Erro ao aplicar anti-status-grupo. Verifique se eu estou como admin do grupo! Detalhes: ${error.message}`,
        );
      }
      return;
    }

    // Figurinha com áudio chega sem stickerMessage (só o campo 134 desconhecido),
    // então o hasDirectMedia abaixo não a enxerga: checa antes, pelo áudio.
    const stickerAudio = getAudioStickerAudio(
      extractMessageContent(webMessage.message) || webMessage.message,
    );

    // anti-sticker-audio apaga toda figurinha com áudio; o anti-gemidão só a
    // que bater com um gemidão cadastrado (por isso só checa se o outro estiver off).
    const deleteAudioSticker =
      !!stickerAudio &&
      (!!antiGroups[remoteJid]?.["anti-sticker-audio"] ||
        (!!antiGroups[remoteJid]?.["anti-gemidao"] &&
          (await isGemidao(stickerAudio))));

    const messageType = Object.keys(readRestrictedMessageTypes()).find((type) =>
      hasDirectMedia(webMessage, type),
    );

    if (!deleteAudioSticker && !messageType) {
      return;
    }

    if (
      !deleteAudioSticker &&
      !antiGroups[remoteJid]?.[`anti-${messageType}`]
    ) {
      return;
    }

    await socket.sendMessage(remoteJid, {
      delete: {
        remoteJid,
        fromMe,
        id: messageId,
        participant: userLid,
      },
    });
  } catch (error) {
    errorLog(
      `Erro ao processar mensagem restrita. Verifique se eu estou como admin do grupo! Detalhes: ${error.message}`,
    );
  }
}
