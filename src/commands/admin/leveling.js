import { PREFIX } from "../../config.js";
import { InvalidParameterError, WarningError } from "../../errors/index.js";
import { isLevelingEnabled, setLevelingEnabled } from "../../utils/database.js";
import { isFalse, isTrue } from "../../utils/index.js";

export default {
  name: "leveling",
  description: "Ativa ou desativa o ganho de XP e os níveis neste grupo.",
  commands: ["leveling", "niveis"],
  usage: `${PREFIX}leveling (1/0)`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ remoteJid, isGroup, args, sendSuccessReply }) => {
    if (!isGroup) {
      throw new WarningError("Este comando só deve ser usado em grupos!");
    }

    const enable = isTrue(args[0]);

    if (!enable && !isFalse(args[0])) {
      throw new InvalidParameterError(
        "Você precisa digitar 1 ou 0 (ligar ou desligar)!",
      );
    }

    if (isLevelingEnabled(remoteJid) === enable) {
      throw new WarningError(
        `Os níveis já estão ${enable ? "ativados" : "desativados"}!`,
      );
    }

    setLevelingEnabled(remoteJid, enable);
    await sendSuccessReply(
      `Níveis ${enable ? "ativados" : "desativados"} com sucesso!`,
    );
  },
};
