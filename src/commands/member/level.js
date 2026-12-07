import { PREFIX } from "../../config.js";
import { getLevelFromXp, getMemberXp } from "../../utils/database.js";

export default {
  name: "level",
  description: "Consulta seu XP e nível neste grupo.",
  commands: ["level"],
  usage: `${PREFIX}level`,
  handle: async ({ remoteJid, userLid, sendReply }) => {
    const xp = getMemberXp(remoteJid, userLid);
    const progress = getLevelFromXp(xp);
    await sendReply(`Seu nível: ${progress.level}\nXP: ${progress.currentXp}/${progress.neededXp} para o próximo nível.`);
  },
};
