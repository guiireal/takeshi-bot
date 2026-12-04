/**
 * Ponte com o sonik (https://github.com/Irithell/sonik): impressão digital de
 * áudio para reconhecer gemidões já cadastrados.
 *
 * Precisa de `sonik`, `ffmpeg` e `fpcalc` no PATH da máquina do bot.
 * Versão verificada contra o código-fonte: v0.2.4 (não rode `sonik update`).
 *
 * @author Dev Gui
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { ASSETS_DIR } from "../config.js";
import { downloadAudioStickerAudio } from "../utils/audioSticker.js";
import { errorLog } from "../utils/logger.js";

export const GEMIDAO_LABEL = "gemidao";

// Impressões digitais (não o áudio) dos gemidões conhecidos, já incluídas no bot.
export const GEMIDAO_STORE = path.join(ASSETS_DIR, "sonik", "gemidao.json");

// shortcut: chute sem calibração (o sonik dá ~0.6 entre áudios diferentes e ~0.95 no mesmo);
// rodar `sonik calibrate` com figurinhas reais e ajustar.
const GEMIDAO_MIN_SIMILARITY = 0.8;

/**
 * Roda um comando do sonik com o áudio no stdin e devolve o JSON de sucesso.
 * O detalhe do erro (caminhos, saída do ffmpeg) vai só pro log, nunca pro chat.
 */
export function runSonik(args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn("sonik", args, { windowsHide: true });
    let stdout = "";

    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stdin.on("error", () => {}); // sonik pode fechar o stdin antes de ler tudo ao falhar
    child.on("error", (error) =>
      reject(
        error.code === "ENOENT"
          ? new Error("sonik não está instalado ou não está no PATH.")
          : error,
      ),
    );
    child.on("close", () => {
      let result;

      try {
        result = JSON.parse(stdout);
      } catch {
        errorLog(`Saída inválida do sonik: ${stdout.trim()}`);
        return reject(new Error("Saída inválida do sonik."));
      }

      if (!result.ok) {
        errorLog(`Erro no sonik: ${result.error?.message}`);
        return reject(new Error(`sonik falhou (${result.error?.code})`));
      }

      resolve(result);
    });

    child.stdin.end(input);
  });
}

/** Na dúvida (sem cadastro, sonik ausente, erro), não é gemidão: nunca apaga à toa. */
export async function isGemidao(audio) {
  if (!fs.existsSync(GEMIDAO_STORE)) {
    return false;
  }

  try {
    const { data } = await runSonik(
      ["analyze", "--store", GEMIDAO_STORE, "--top-k", "1", "-"],
      await downloadAudioStickerAudio(audio),
    );

    return (
      data.top_match?.label === GEMIDAO_LABEL &&
      data.top_match.similarity >= GEMIDAO_MIN_SIMILARITY
    );
  } catch (error) {
    errorLog(`Erro ao verificar gemidão: ${error.message}`);
    return false;
  }
}
