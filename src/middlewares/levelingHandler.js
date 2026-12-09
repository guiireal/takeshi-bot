import { addMessageXp, getLevelFromXp } from "../utils/database.js";

// Uma mensagem a cada 30s rende XP: flood não sobe ninguém no ranking.
const XP_COOLDOWN_MS = 30_000;
const lastXpAt = new Map();

/**
 * Dá XP a quem conversa no grupo (com /leveling 1) e avisa quando sobe de nível.
 *
 * @param {{ webMessage: any, commonFunctions: CommandHandleProps }} params
 */
export async function handleLeveling({ webMessage, commonFunctions }) {
  const { isGroup, remoteJid, userLid, sendText } = commonFunctions;

  if (!isGroup || !userLid || webMessage.key?.fromMe) {
    return;
  }

  const key = `${remoteJid}:${userLid}`;
  const now = Date.now();

  if (now - (lastXpAt.get(key) || 0) < XP_COOLDOWN_MS) {
    return;
  }

  // Marca antes de ler o arquivo: grupo com níveis desligados também não lê a cada mensagem.
  lastXpAt.set(key, now);
  const xp = addMessageXp(remoteJid, userLid, webMessage.pushName);

  if (xp === null) {
    return;
  }

  const { level } = getLevelFromXp(xp);

  if (level > getLevelFromXp(xp - 1).level) {
    await sendText(
      `🎉 @${userLid.split("@")[0]} subiu para o nível ${level}!`,
      [userLid],
    );
  }
}
