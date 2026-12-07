import { PREFIX } from "../../config.js";
import { getLevelingMemberName, getLevelingRank } from "../../utils/database.js";

export default {
  name: "rank",
  description: "Exibe os 10 membros com mais XP neste grupo.",
  commands: ["rank"],
  usage: `${PREFIX}rank`,
  handle: async ({ remoteJid, sendReply, socket }) => {
    const ranking = getLevelingRank(remoteJid);
    if (!ranking.length) {
      await sendReply("Ainda não há XP registrado neste grupo.");
      return;
    }
    const metadata = await socket.groupMetadata(remoteJid);
    const lines = ranking.map(({ memberId, xp, level }, index) => {
      const participant = metadata.participants.find((item) =>
        [item.id, item.jid, item.lid, item.phoneNumber].includes(memberId),
      ) || metadata.participants.find((item) =>
        [item.id, item.jid, item.lid, item.phoneNumber].some((id) => id && id.split("@")[0] === memberId.split("@")[0]),
      );
      const rawNumber = participant?.phoneNumber || participant?.jid || memberId;
      const phoneNumber = rawNumber.split("@")[0].replace(/\D/g, "");
      const displayNumber = phoneNumber ? `+${phoneNumber}` : "Número indisponível";
      return `${index + 1}º — ${displayNumber} — nível ${level} (${xp} XP)`;
    });
    await sendReply(`🏆 *Ranking de níveis*\n\n${lines.join("\n")}`);
  },
};
