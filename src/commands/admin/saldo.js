import axios from "axios";
import { PREFIX, SPIDER_API_BASE_URL } from "../../config.js";
import { DangerError } from "../../errors/index.js";
import { getSpiderApiToken } from "../../utils/database.js";

// shortcut: fallback para os campos requests_*, que a API remove em 23/01/2027; apague depois disso.
function formatCredits(credits, requests) {
  const value = credits ?? requests;
  return value != null ? Number(value).toLocaleString("pt-BR") : "0";
}

export default {
  name: "saldo",
  description: "Consulta o saldo de créditos restantes da Spider X API",
  commands: ["saldo", "balance", "creditos"],
  usage: `${PREFIX}saldo`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ sendSuccessReply }) => {
    const token = getSpiderApiToken();

    const response = await axios.get(
      `${SPIDER_API_BASE_URL}/saldo?api_key=${token}`,
    );

    if (!response.data.success) {
      throw new DangerError(
        `Erro ao consultar saldo! ${response.data.message ?? ""}`.trim(),
      );
    }

    const { plan, end_date, ...data } = response.data;
    const [year, month, day] = end_date.split("-");
    const total = formatCredits(data.total_credits, data.total_requests);
    const used = formatCredits(data.credits_used, data.requests_used);
    const left = formatCredits(data.credits_left, data.requests_left);

    await sendSuccessReply(`🤖 *Saldo da Spider X API*

📦 *Plano:* ${plan}
📊 *Resumo:* ${used}/${total} créditos
🔢 *Créditos restantes:* ${left}
📅 *Validade do plano:* ${day}/${month}/${year}`);
  },
};
