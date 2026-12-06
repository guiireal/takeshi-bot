import { PREFIX } from "../../config.js";
import { InvalidParameterError } from "../../errors/index.js";
import { setSpiderApiToken } from "../../utils/database.js";

export default {
  name: "set-spider-api-token",
  description: "Mudo o token da API do Spider",
  commands: [
    "setspiderapitoken",
    "alteraspiderapitoken",
    "alterarspiderapitoken",
    "mudaspiderapitoken",
    "mudarspiderapitoken",
    "spiderapitoken",
  ],
  usage: `${PREFIX}setspiderapitoken token aqui`,
  handle: async ({ args, sendSuccessReply }) => {
    if (!args.length) {
      throw new InvalidParameterError(
        "Você deve fornecer um token!\n\nObtenha em: https://api.spiderx.com.br",
      );
    }

    if (args[0].length < 8 || args[0].length > 25) {
      throw new InvalidParameterError(
        "O token deve ter entre 8 e 25 caracteres!",
      );
    }

    setSpiderApiToken(args[0]);

    await sendSuccessReply("Token da Spider API alterado com sucesso!");
  },
};
