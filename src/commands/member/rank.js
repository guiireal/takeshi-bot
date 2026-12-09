import { PREFIX } from "../../config.js";
import { WarningError } from "../../errors/index.js";
import { getLevelingRank, isLevelingEnabled } from "../../utils/database.js";

const MEDALS = ["🥇", "🥈", "🥉"];

export default {
  name: "rank",
  description: "Mostra os 10 membros com mais XP neste grupo.",
  commands: ["rank", "ranking"],
  usage: `${PREFIX}rank`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ remoteJid, isGroup, sendReply }) => {
    if (!isGroup || !isLevelingEnabled(remoteJid)) {
      throw new WarningError(
        `Os níveis não estão ativos aqui. Um admin pode ligar com ${PREFIX}leveling 1.`,
      );
    }

    const ranking = getLevelingRank(remoteJid);

    if (!ranking.length) {
      await sendReply("Ainda não há XP registrado neste grupo.");
      return;
    }

    // Mostra o nome, não o número: sem expor telefone e sem notificar ninguém.
    const lines = ranking.map(
      ({ name, xp, level }, index) =>
        `${MEDALS[index] || `${index + 1}º`} ${name || "Membro"} — nível ${level} (${xp} XP)`,
    );

    await sendReply(`🏆 *Ranking de níveis*\n\n${lines.join("\n")}`);
  },
};
