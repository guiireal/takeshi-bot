/**
 * Ponte com o sonik (https://github.com/Irithell/sonik): impressão digital de
 * áudio para reconhecer gemidões já cadastrados.
 *
 * Precisa de `sonik`, `ffmpeg` e `fpcalc` 1.6+ no PATH ou, para `sonik` e `fpcalc`,
 * na pasta bin/ do bot (ver README, seção Anti-gemidão).
 * Versão verificada contra o código-fonte: v0.3.3, build "managed" (o `sonik update` não acessa a rede).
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

// sonik 0.3+: fração do áudio mais curto que o alinhamento cobriu. Abaixo disso
// a nota alta vem de um trecho pequeno. A 0.2.4 não manda o campo e segue só pela nota.
// shortcut: chute sem calibração; ajustar com `sonik calibrate` se aparecer falso positivo.
const GEMIDAO_MIN_COVERAGE = 0.5;

/**
 * Binário na pasta bin/ do bot (hosts sem acesso root), ou undefined para usar o do PATH.
 * Arquivo enviado por SFTP costuma chegar sem permissão de execução, então ela é dada aqui.
 */
function localBinary(name) {
  const file = path.resolve(ASSETS_DIR, "..", "bin", process.platform === "win32" ? `${name}.exe` : name);

  if (!fs.existsSync(file)) {
    return undefined;
  }

  try {
    fs.chmodSync(file, 0o755);
  } catch {}

  return file;
}

/**
 * Roda um comando do sonik com o áudio no stdin e devolve o JSON de sucesso.
 * O detalhe do erro (caminhos, saída do ffmpeg) vai só pro log, nunca pro chat.
 */
export function runSonik(args, input) {
  return new Promise((resolve, reject) => {
    const fpcalc = localBinary("fpcalc");
    const child = spawn(localBinary("sonik") ?? "sonik", args, {
      windowsHide: true,
      env: fpcalc ? { ...process.env, SONIK_FPCALC_PATH: fpcalc } : process.env,
    });
    let stdout = "";

    child.stdout.on("data", (chunk) => (stdout += chunk));
    child.stdin.on("error", () => {}); // sonik pode fechar o stdin antes de ler tudo ao falhar
    child.on("error", (error) =>
      reject(
        error.code === "ENOENT"
          ? new Error("sonik não está instalado (nem no PATH, nem na pasta bin/ do bot).")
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
      data.top_match.similarity >= GEMIDAO_MIN_SIMILARITY &&
      (data.top_match.coverage ?? 1) >= GEMIDAO_MIN_COVERAGE
    );
  } catch (error) {
    errorLog(`Erro ao verificar gemidão: ${error.message}`);
    return false;
  }
}
