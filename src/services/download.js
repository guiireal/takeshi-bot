/**
 * Download de arquivos por URL, com novas tentativas em falhas temporárias.
 *
 * @author Dev Gui
 */
import { WarningError } from "../errors/index.js";

const DEFAULT_ATTEMPTS = 3;
const DEFAULT_TIMEOUT_MS = 60_000;
const DEFAULT_RETRY_DELAY_MS = 1000;

/**
 * Baixa uma URL e devolve o conteúdo como Buffer.
 *
 * @param {string} url
 * @param {{ attempts?: number, timeoutMs?: number, retryDelayMs?: number, errorMessage?: string }} [options]
 * @returns {Promise<Buffer>}
 */
export async function downloadBufferFromURL(
  url,
  {
    attempts = DEFAULT_ATTEMPTS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retryDelayMs = DEFAULT_RETRY_DELAY_MS,
    errorMessage = "Não consegui baixar o arquivo!",
  } = {},
) {
  let lastError;

  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      const response = await fetch(url, {
        signal: AbortSignal.timeout(timeoutMs),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      lastError = error;

      if (attempt < attempts) {
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelayMs * attempt),
        );
      }
    }
  }

  throw new WarningError(
    `${errorMessage}: ${lastError?.message || "erro desconhecido"}`,
  );
}
