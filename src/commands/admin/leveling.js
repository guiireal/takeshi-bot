import { PREFIX } from "../../config.js";
import { InvalidParameterError, WarningError } from "../../errors/index.js";
import { isLevelingEnabled, setLevelingEnabled } from "../../utils/database.js";
import { isFalse, isTrue } from "../../utils/index.js";

export default {
  name: "leveling",
  description: "Ativa ou desativa o ganho de XP neste grupo.",
  commands: ["leveling"],
  usage: `${PREFIX}leveling (0/1)`,
  handle: async ({ args, remoteJid, sendReply, sendSuccessReact }) => {
    if (!args.length || (!isTrue(args[0]) && !isFalse(args[0]))) {
      throw new InvalidParameterError("Use 1 para ativar ou 0 para desativar o leveling.");
    }
    const enabled = isTrue(args[0]);
    if (isLevelingEnabled(remoteJid) === enabled) {
      throw new WarningError(`O recurso de leveling já está ${enabled ? "ativado" : "desativado"}!`);
    }
    setLevelingEnabled(remoteJid, enabled);
    await sendSuccessReact();
    await sendReply(`Leveling ${enabled ? "ativado" : "desativado"} com sucesso!`);
  },
};
