import { PREFIX } from "../../config.js";
import { InvalidParameterError, WarningError } from "../../errors/index.js";
import {
  isActiveGroupRestriction,
  updateIsActiveGroupRestriction,
} from "../../utils/database.js";
import { isFalse, isTrue } from "../../utils/index.js";

export default {
  name: "anti-gemidao",
  description:
    "Ativa/desativa o anti-gemidão no grupo, apagando figurinhas com áudio de gemidão cadastrado.",
  commands: ["anti-gemidao", "anti-gemido"],
  usage: `${PREFIX}anti-gemidao (1/0)`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ remoteJid, isGroup, args, sendSuccessReply }) => {
    if (!isGroup) {
      throw new WarningError("Este comando só deve ser usado em grupos!");
    }
    if (!args.length) {
      throw new InvalidParameterError(
        "Você precisa digitar 1 ou 0 (ligar ou desligar)!",
      );
    }
    const on = isTrue(args[0]);
    const off = isFalse(args[0]);
    if (!on && !off) {
      throw new InvalidParameterError(
        "Você precisa digitar 1 ou 0 (ligar ou desligar)!",
      );
    }
    const active = isActiveGroupRestriction(remoteJid, "anti-gemidao");
    if ((on && active) || (off && !active)) {
      throw new WarningError(
        `O recurso de anti-gemidão já está ${on ? "ativado" : "desativado"}!`,
      );
    }
    updateIsActiveGroupRestriction(remoteJid, "anti-gemidao", on);
    await sendSuccessReply(
      `Anti-gemidão ${on ? "ativado" : "desativado"} com sucesso!`,
    );
  },
};
