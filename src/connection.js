/**
 * Script de
 * inicialização do bot.
 *
 * Este script é
 * responsável por
 * iniciar a conexão
 * com o WhatsApp.
 *
 * Não é recomendado alterar
 * este arquivo,
 * a menos que você saiba
 * o que está fazendo.
 *
 * @author Dev Gui
 */
import { createSqliteStore } from "@zapo-js/store-sqlite";
import boxen from "boxen";
import chalk from "chalk";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pino from "pino";
import {
  createStore,
  fetchLatestWaMobileVersion,
  isBroadcastJid,
  isNewsletterJid,
  isStatusBroadcastJid,
  WaClient,
} from "zapo-js";
import { PREFIX, TEMP_DIR } from "./config.js";
import { load } from "./loader.js";
import { onlyNumbers, question } from "./utils/index.js";
import {
  bannerLog,
  errorLog,
  getTerminalWidth,
  infoLog,
  successLog,
  warningLog,
} from "./utils/logger.js";
import { installPresenceRefresh } from "./utils/presenceRefresh.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

if (!fs.existsSync(TEMP_DIR)) {
  fs.mkdirSync(TEMP_DIR, { recursive: true });
}

const minuteToMillisecond = (minute) => minute * 60 * 1000;

const logger = pino(
  { timestamp: () => `,"time":"${new Date().toJSON()}"` },
  pino.destination(path.join(TEMP_DIR, "wa-logs.txt")),
);

logger.level = "error";

const MAX_RECONNECT_ATTEMPTS = 10;

const FATAL_DISCONNECT_REASONS = new Set([
  "stream_error_replaced",
  "stream_error_device_removed",
  "stream_error_force_logout",
  "failure_not_authorized",
  "failure_banned",
  "failure_locked",
  "failure_bad_user_agent",
  "primary_identity_key_change",
]);

function formatPairingCode(code) {
  if (!code) return code;

  return code?.match(/.{1,4}/g)?.join("-") || code;
}

function clearScreenWithBanner() {
  console.clear();
  bannerLog();
}

function pairingBoxWidth() {
  return Math.max(28, Math.min(getTerminalWidth() - 4, 64));
}

function createWaStore() {
  const authFolder = path.resolve(__dirname, "..", "assets", "auth", "zapo");

  if (!fs.existsSync(authFolder)) {
    fs.mkdirSync(authFolder, { recursive: true });
  }

  const sqlite = createSqliteStore({
    path: path.join(authFolder, "state.sqlite"),
    // SQLite do próprio Node. No Termux não precisa compilar addon nativo.
    driver: "node",
  });

  return createStore({
    backends: { sqlite },
    providers: {
      auth: "sqlite",
      signal: "sqlite",
      preKey: "sqlite",
      session: "sqlite",
      identity: "sqlite",
      senderKey: "sqlite",
      appState: "sqlite",
      privacyToken: "sqlite",
      messages: "none",
      threads: "none",
      contacts: "none",
    },
  });
}

const MOBILE_VERSION_FALLBACK = "2.26.27.70";

async function buildWaClientOptions(store) {
  const baseOptions = {
    store,
    sessionId: "default",
    recoverFromClientTooOld: true,
    markOnlineOnConnect: false,
    messageAckTimeoutMs: 10_000,
    messageMaxAttempts: 3,
    messageRetryDelayMs: 5_000,
    keepAliveIntervalMs: 30_000,
    iqTimeoutMs: minuteToMillisecond(2),
    history: { enabled: false },
  };

  try {
    const credentials = await store.session("default").auth.load();
    const hasRegisteredSession = Boolean(
      credentials?.meJid || credentials?.meLid,
    );

    if (!hasRegisteredSession) {
      infoLog("Modo de conexão: web/companion (sessão ainda não registrada).");
      return baseOptions;
    }

    infoLog("Modo de conexão: mobile (Android).");

    return {
      ...baseOptions,
      mobileTransport: {
        deviceInfo: {
          manufacturer: "Google",
          device: "Pixel",
          osVersion: "14",
          osBuildNumber: "BP11.241121.010",
          appVersion: "2.24.24.76",
          mcc: "000",
          mnc: "000",
          localeLanguageIso6391: "pt",
          localeCountryIso31661Alpha2: "BR",
        },
      },
      // Versão fixa envelhece e vira failure_client_too_old; busca a atual a cada conexão.
      version: async () => {
        try {
          const { version } = await fetchLatestWaMobileVersion({
            timeoutMs: 10_000,
          });
          infoLog(`Versão mobile em uso: ${version}`);
          return version;
        } catch (error) {
          warningLog(
            `Não foi possível buscar a versão mobile atual: ${error.message}`,
          );
          return MOBILE_VERSION_FALLBACK;
        }
      },
    };
  } catch (error) {
    warningLog(
      `Não foi possível verificar a sessão persistida: ${error.message}`,
    );
    return baseOptions;
  }
}

export async function connect() {
  const store = createWaStore();
  const client = new WaClient(await buildWaClientOptions(store), logger);

  installPresenceRefresh(client, logger);

  client.ignoreKey((m) => {
    if (m.fromMe && m.kind === "message") {
      return true;
    }

    const jid = m.remoteJid ?? "";
    return (
      isBroadcastJid(jid) || isStatusBroadcastJid(jid) || isNewsletterJid(jid)
    );
  });

  let pairingHandled = false;

  const ensurePairingCode = async () => {
    if (pairingHandled) {
      return;
    }

    pairingHandled = true;

    clearScreenWithBanner();
    console.log(
      boxen(
        `${chalk.white.bold("Informe o número do bot")}\n${chalk.gray("(SP/RJ exigem 9º dígito)")}\n\n${chalk.gray("Exemplo:")} ${chalk.blue("+5511912345678")}\n${chalk.gray("Demais estados:")} ${chalk.blue("+554112345678")}`,
        {
          padding: 1,
          margin: { bottom: 1 },
          borderStyle: "round",
          borderColor: "blue",
          title: "📱 Pareamento",
          titleAlignment: "center",
          width: pairingBoxWidth(),
        },
      ),
    );

    const phoneNumber = await question(chalk.blue.bold("Número: "));

    if (!phoneNumber) {
      errorLog(
        'Número de telefone inválido! Tente novamente com o comando "npm start".',
      );

      process.exit(1);
    }

    try {
      const code = await client.auth.requestPairingCode(
        onlyNumbers(phoneNumber),
      );

      console.log(
        boxen(
          `${chalk.gray("Digite este código em")}\n${chalk.white("WhatsApp → Aparelhos conectados → Conectar com número de telefone")}\n\n${chalk.yellow.bold(formatPairingCode(code))}`,
          {
            padding: 1,
            margin: { top: 1, bottom: 1 },
            borderStyle: "round",
            borderColor: "yellow",
            title: "🔑 Código de pareamento",
            titleAlignment: "center",
            textAlignment: "center",
            width: pairingBoxWidth(),
          },
        ),
      );
    } catch (error) {
      errorLog(`Falha ao solicitar código de pareamento: ${error.message}`);
      pairingHandled = false;
    }
  };

  client.on("auth_pairing_required", ensurePairingCode);
  client.on("auth_qr", ensurePairingCode);

  client.on("auth_paired", () => {
    successLog("✅ Dispositivo pareado com sucesso!");
  });

  let reconnectAttempts = 0;

  client.on("connection", async (event) => {
    if (event.status === "open") {
      reconnectAttempts = 0;

      clearScreenWithBanner();
      successLog("✅ Bot iniciado com sucesso!");
      successLog("Fui conectado com sucesso!");
      successLog(
        `✅ Estou pronto para uso!
Verifique o prefixo, digitando a palavra "prefixo" no WhatsApp.
O prefixo padrão definido no config.js é ${PREFIX}`,
      );
      return;
    }

    if (event.isLogout) {
      errorLog("Bot desconectado (logout)!");
      return;
    }

    if (FATAL_DISCONNECT_REASONS.has(event.reason)) {
      errorLog(
        `Desconexão fatal (${event.reason}). Não vou tentar reconectar automaticamente.`,
      );
      return;
    }

    if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
      errorLog(
        `Limite de ${MAX_RECONNECT_ATTEMPTS} tentativas de reconexão atingido. Encerrando.`,
      );
      return;
    }

    const delayMs = Math.min(30_000, 1_000 * 2 ** reconnectAttempts);
    reconnectAttempts += 1;

    warningLog(
      `Conexão fechada (${event.reason}). Tentando reconectar em ${delayMs}ms (tentativa ${reconnectAttempts}/${MAX_RECONNECT_ATTEMPTS})...`,
    );

    await new Promise((resolve) => setTimeout(resolve, delayMs));

    try {
      await client.connect();
    } catch (error) {
      errorLog(`Falha ao reconectar: ${error.message}`);
    }
  });

  load(client);

  await client.connect();

  return client;
}
