import { PREFIX } from "../../config.js";
import { WarningError } from "../../errors/index.js";
import {
  getLevelFromXp,
  getMemberXp,
  isLevelingEnabled,
} from "../../utils/database.js";

export default {
  name: "level",
  description: "Mostra seu nível e XP neste grupo.",
  commands: ["level", "nivel", "xp"],
  usage: `${PREFIX}level`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ remoteJid, isGroup, userLid, sendReply }) => {
    if (!isGroup || !isLevelingEnabled(remoteJid)) {
      throw new WarningError(
        `Os níveis não estão ativos aqui. Um admin pode ligar com ${PREFIX}leveling 1.`,
      );
    }

    const { level, currentXp, neededXp } = getLevelFromXp(
      getMemberXp(remoteJid, userLid),
    );

    await sendReply(
      `⭐ Seu nível: *${level}*\nXP: ${currentXp}/${neededXp} para o próximo nível.`,
    );
  },
};
