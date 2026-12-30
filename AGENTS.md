# TAKESHI BOT AGENT GUIDE

This file is the single source of truth for agents and contributors who need fast, reliable project context.

Use it as the primary documentation for:

- architecture and runtime flow
- command authoring rules
- configuration and persistence rules
- service boundaries
- supported hosting context
- AI-agent operating rules and local skills

For installation walkthroughs and end-user tutorials, see `README.md`.

## PROJECT_OVERVIEW

**Takeshi Bot** is a modular WhatsApp bot framework built on Baileys 7.3.1.

Core principles:

- file-oriented command architecture instead of giant switch/case handlers
- clear separation of permissions by folder
- simple JSON persistence
- reusable services and middleware
- code optimized for readability and maintenance

Permission model:

- `src/commands/owner` → bot owner features
- `src/commands/admin` → group administration features
- `src/commands/member` → features available to regular members

The project philosophy is simple: code for humans first.

## ARCHITECTURE

Main runtime flow:

1. `index.js` or `src/index.js` boots the bot.
2. `src/connection.js` builds the Baileys socket (`makeWASocket`, `autoConnect: false`)
 with `useSqliteAuthState` backed by Node's `node:sqlite`,
 opens the connection, handles pairing, and registers listeners via `src/loader.js`
 before connecting.
3. `src/loader.js` subscribes to `client.on("message" | "call" | "group")` and wraps
   event execution with safe error handling. It also builds the compatibility
   `socket` object (`src/services/wa.js`) passed down to everything below.
4. `src/middlewares/onMessage.js` receives one inbound message event at a time,
   filters stale events, handles muted users, and injects common functions.
   Participant add/remove is a *separate* `group` event, handled directly in
   `src/loader.js` — it does not go through `onMessage.js`.
5. `src/utils/dynamicCommand.js` validates prefix, permission, group state, and dispatches the selected command.
6. `src/services/*` and `src/utils/*` provide integrations, media processing, database access, and helpers.

High-value architectural notes:

- the bot stores its WhatsApp auth state in a SQLite file under `assets/auth/baileys/`
 (see `src/connection.js`). A legacy multi-file session in that same folder is
 copied once with `migrateAuthState`. A zapo session in `assets/auth/zapo/` does
 not convert: the bot pairs again.
- `src/services/wa.js` is a compatibility adapter: it exposes the same
  `sendMessage` / `groupMetadata` / `groupParticipantsUpdate` / etc. shape the
  codebase has always used, translating each call to the matching zapo
  coordinator (`client.message`, `client.group`, `client.presence`, ...).
  Prefer extending this adapter over reaching for `client` (`socket.client`)
  directly in commands, so the whole codebase keeps one send-shape.
- `src/services/interactiveMessages.js` builds native buttons/lists/carousels
  (`interactiveMessage`/`nativeFlowMessage`) from the legacy `buttons` /
  `interactiveButtons` / `sections` / `cards` DSL — no Baileys patch needed.
  `wa.js` relays them with the `<biz>` node from Baileys' `getBizNodeForMessage`
  (native_flow forced to `mixed`, plus `biz_bot` in private chats). The native
  Baileys 7.2 keys (`interactive`, `list`, `replyButtons`, `template`) are not
  part of that DSL and go straight to `sendMessage`, which adds `<biz>` itself.
- TIMEOUT_IN_MILLISECONDS_BY_EVENT throttles event handling to reduce spam-ban risk
- `badMacHandler` is a defensive net for Signal/session-decrypt errors
- `loadCommonFunctions.js` is the main injection layer for command helpers

## CORE_FILES

| Path | Responsibility |
| --- | --- |
| `index.js` | Root entrypoint for hosts that expect a root `index.js`. |
| `src/index.js` | Main source entrypoint. |
| `src/config.js` | Core runtime configuration, tokens, directories, flags, and platform settings. |
| `src/connection.js` | Baileys socket, SQLite auth, pairing and reconnect. |
| `src/loader.js` | `messages.upsert`, `call` and `group-participants.update`. |
| `src/services/wa.js` | Send helpers the Baileys socket does not build: buttons, audio stickers, rich responses. |
| `src/services/interactiveMessages.js` | Buttons/lists/carousel DSL → native `interactiveMessage` builder. |
| `src/middlewares/onMessage.js` | Main inbound message processing pipeline (one event at a time). |
| `src/middlewares/customMiddleware.js` | Official extension point for custom global logic. |
| `src/utils/dynamicCommand.js` | Prefix validation, permission enforcement, and command dispatch. |
| `src/utils/loadCommonFunctions.js` | Injected helper functions used by command handlers. |
| `src/utils/database.js` | Safe access layer for JSON persistence. |
| `src/@types/index.d.ts` | Typing and documentation for command and middleware props. |
| `src/services/spider-x-api.js` | Spider X integration for downloads, AI, Pinterest, Brat, and related endpoints. |
| `src/services/sticker.js` | Sticker processing and EXIF handling. |
| `src/services/ffmpeg.js` | Media conversion and audio/video processing. |
| `src/services/profile.js` | Profile picture download/fallback helper. |
| `src/services/chat-theme.js` | Group chat theme/wallpaper (`CHAT_THEME_SETTING`); uploads to `/mms/chat-wallpaper-image` and publishes with `relayMessage`. |

## COMMAND_GUIDE

Command template:

```javascript
import { PREFIX } from "../../config.js";
import { InvalidParameterError } from "../../errors/index.js";

export default {
  name: "command",
  description: "What it does",
  commands: ["alias1", "alias2"],
  usage: `${PREFIX}command <args>`,
  handle: async ({ sendReply, args }) => {
    if (!args[0]) throw new InvalidParameterError("Missing arguments!");
    await sendReply("Success!");
  },
};
```

Command authoring rules:

- always use injected helpers from `handle()` before introducing new low-level logic
- hyphens only in the command file name and its `name` field (e.g. `sticker-audio.js`, `name: "sticker-audio"`); everything users see or type is unhyphenated: `commands` aliases, `usage`, menus and messages (`stickeraudio`, `${PREFIX}antilink`). `formatCommand()` strips punctuation, so `gpt-6-luna` and `gpt6luna` are the same command: never register both
- never manually enforce owner/admin/member permission inside the command if folder placement already defines it
- use `src/errors/` custom errors for automatic user-facing responses
- keep commands focused and readable
- prefer existing helpers and services over duplicating code
- if a command needs persistence, go through `src/utils/database.js`

## TYPING_AND_MIDDLEWARE

Typing lives in `src/@types/index.d.ts`.

Important interfaces:

- `CommandHandleProps`
- `CustomMiddlewareProps`

Useful `handle()` capabilities:

- media flags: `isImage`, `isVideo`, `isAudio`, `isSticker`
- send helpers: `sendReply()`, `sendSuccessReply()`, `sendReact()`, `sendImageFromURL()`, `sendStickerFromFile()`
- download helpers: `downloadImage()`, `downloadVideo()`, `downloadAudio()`, `downloadSticker()`
- context values: `args`, `fullArgs`, `fullMessage`, `remoteJid`, `replyText`, `userLid`

Custom global logic should go into `src/middlewares/customMiddleware.js`.

Use it for:

- custom logs
- extra validations
- automatic reactions
- per-group behavior
- custom participant hooks

Do not modify core middleware flow unless there is a real architectural need.

## DATA_RULES

The bot uses JSON files in `database/` for persistence.

Important files:

| File | Role |
| --- | --- |
| `config.json` | runtime values: `spider_api_token`, `linker_api_key`, welcome/exit messages, `setup_completed`, and other mutable settings |
| `prefix-groups.json` | custom prefixes per group |
| `auto-responder.json` | trigger/answer entries |
| `muted.json` | muted users by group |
| `inactive-groups.json` | groups where the bot is disabled |
| `group-restrictions.json` | restrictions by message type |

Mandatory rule:

- **never** read these files directly with `fs.readFileSync` inside commands
- always use `src/utils/database.js`

This keeps persistence behavior consistent and avoids duplicated parsing logic.

## ANTI_PAYMENT

Two entry points punish a payment message:

- direct: the bot reads a payment message live in the group (`messageHandler`)
- quoted: a member replies to a payment message, and the ORIGINAL author is
  removed, never the one who quoted (`handleQuotedPaymentRestriction`)

The quoted path is forgeable — `contextInfo.participant` and `quotedMessage` come
from the client — so it is gated by `src/utils/messageEnvelopeRegistry.js`, an
in-memory record of every group message envelope the bot received.

Deliberate rule: **only a message the bot actually read as a payment corroborates
a quote.** A message whose content was never decrypted does NOT corroborate.

| Recorded state | Quote outcome |
| --- | --- |
| `payment` (bot read a payment) | corroborated → punishes |
| `other` (readable, not payment) | contradicted → never punishes |
| `unreadable` (never decrypted) | not corroborated → never punishes |
| not recorded at all | not corroborated → never punishes |

An undecryptable message is indistinguishable from an ordinary message lost to a
Signal session failure, so it is never treated as evidence: acting on it removes
innocent members. The failure mode is always conservative — when in doubt, do not
punish. Do not punish based on undecryptable messages without a new signal that
actually proves payment content.

## ANTI_STEALTH

A "mensagem invisível" é uma divulgação enviada com a chave de sessão do grupo
retida (sender-key-withheld): o WhatsApp entrega o stanza, o membro lê, e o bot
**não decifra nada**. Ela nunca vira evento `message`, então anti-link,
anti-product e anti-payment jamais rodam sobre ela.

A única superfície é o stanza cru: o zapo não acha handler e emite
`debug_unhandled_stanza` com `reason = "message.decrypt_failed.skmsg"`. Isso dá
autor e id da mensagem, mesmo sem o conteúdo. Sem patch de dependência.

| Arquivo | Papel |
| --- | --- |
| `src/utils/stealthMessage.js` | Traduz o `debug_unhandled_stanza` em detecção (`groupJid`, `authorIds`, `messageId`, `hiddenAttribute`) e assina o evento no client. |
| `src/utils/stealthRetry.js` | Janela de graça de 5s: se a mensagem chegar decifrada nesse intervalo (reentrega), a defesa é abortada. |
| `src/utils/stealthDefenseState.js` | Contagem por autor em janela de 30s, dedup de reentrega, e incidente de grupo (fecha uma vez, reabre com debounce de 8s). |
| `src/utils/antiStealthAction.js` | Orquestra a punição: fecha o grupo, remove o autor, revoga a rajada, limpa o chat, reabre. |

Regras deliberadas, no mesmo espírito conservador do anti-payment:

- **uma falha isolada nunca pune.** Sessão dessincronizada produz o mesmo
  sintoma. Só a partir de `ATTACK_THRESHOLD` (3) mensagens indecifráveis do
  mesmo autor na janela de 30s a defesa dispara
- falha reentregue com o mesmo id conta uma vez só
- mensagens com `decrypt-fail=hide` (classe reação/pin) não contam: não cabe
  divulgação nelas
- admin do grupo, dono e o próprio bot são preservados
- grupo que já estava fechado pelos admins não é reaberto pelo bot
- ligado por grupo com `/anti-stealth 1` (`group-restrictions.json`)

O envelope da mensagem invisível é gravado no `messageEnvelopeRegistry` como
`unreadable`, o que mantém a regra do anti-payment intacta (não corrobora
marcação) e ainda permite detectar marcação forjada que aponte outro autor.

## SERVICES

### Spider X API

`src/services/spider-x-api.js` powers:

- downloads from TikTok, YouTube, Instagram, Facebook, Pinterest
- AI endpoints such as Gemini, GPT-6 Luna, Recraft
- sticker endpoints such as `attp`, `ttp`, and `brat`
- utility endpoints used by several commands

It depends on `SPIDER_API_TOKEN`, which can come from:

- `src/config.js`
- runtime database config through `/set-spider-api-token`

### Media Services

`src/services/ffmpeg.js` handles media conversion, including audio normalization and voice-note friendly formats.

`src/services/sticker.js` handles:

- static sticker processing
- animated sticker workflows
- EXIF metadata
- WebP packaging

## STACK

Runtime and dependency snapshot is in the root `package.json`

Project-level scripts:

- `npm start`
- `npm test`
- `npm run test:all`

## BAILEYS_INTEGRATION

The bot runs on `baileys@7.3.1` from the npm registry, with one small patch
(`patches/baileys+7.3.1.patch`, applied by `patch-package` on `postinstall`)
that lets `relayMessage` set `<enc>` attributes for `/tema`. Nothing is
committed under `node_modules/`. Since 7.2.0 the
protobuf comes from `protococktail` and already knows the audio sticker
(fields 134/26) and `CHAT_THEME_SETTING`, so the old `protoExtensions.js` was
removed: do not re-add encoder patches.

Auth uses `useSqliteAuthState` with a `node:sqlite` handle, so Termux does not
compile `better-sqlite3`. The socket is created with `autoConnect: false` and
reconnects trivial drops itself. `loggedOut`, `forbidden`, `connectionReplaced`
and `multideviceMismatch` destroy the socket.

`src/services/wa.js` only adds what `sendMessage` does not build: interactive
buttons, lists and carousels (`relayMessage`), audio stickers, GIF dimensions
and the rich-response stanza type. Audio stickers carry what iOS and WhatsApp
Web need: only the sound sticker wrapper (never the sticker also in the
top-level field), no `ptt` tag, `isAnimated: true`, `seconds` and a 64-bar
`waveform` (ffmpeg, `getAudioInfo`), WebP `width`/`height`, `stickerSentTs`,
`messageContextInfo.messageSecret` and a generated message id. The
`streamingSidecar` comes from Baileys (7.3.0+). Group entry and exit arrive as
`group-participants.update`, not as a message.

Anti-stealth stays idle. Baileys 7.3.1 does not emit the raw
`message.decrypt_failed.skmsg` stanza with author and id. A generic decrypt
failure is not treated as an attack.

## HOSTING_AND_PTERODACTYL

The project README currently highlights the supported hosts in its installation section.
Treat `README.md` as the source of truth for host names and links.

Installation tutorials stay in `README.md`.

If the topic is about hosting, VPS setup, startup configuration, schedules, SFTP, Pterodactyl panel usage, or backup flow, agents should also load:

- `.agents/skills/pterodactyl-specialist/SKILL.md`

That skill is the specialized source for Pterodactyl guidance.

## STABILITY_AND_ERRORS

Stability mechanisms:

- `DEVELOPER_MODE` in `src/config.js` increases logging
- runtime logs are stored in `assets/temp/wa-logs.txt`
- `src/utils/badMacHandler.js` helps recover from repeated session failures
- TIMEOUT_IN_MILLISECONDS_BY_EVENT throttles event execution

Use these custom error classes:

- `InvalidParameterError`
- `WarningError`
- `DangerError`

These are expected by the bot flow and produce cleaner automatic replies.

## AGENT_RULES

Agents working in this repository should follow these rules:

- prefer `AGENTS.md` as the primary project context source
- use `README.md` for installation and end-user tutorials
- treat the repository as modular and file-oriented
- avoid manual JSON reads from `database/` in command code
- prefer existing helpers and services before adding new primitives
- never modify `assets/auth/` manually
- when supporting users, stay read-only unless explicitly asked to change code
- when support needs extra context, load only the relevant sections or files
- never expose the values of `OPENAI_API_KEY`, `LINKER_API_KEY`, `SPIDER_API_TOKEN`, or tokens stored in `database/config.json`
- first-install wizard lives in `src/utils/setup.js` (base limpa/completa, Spider, Linker) and runs once from `src/index.js` before pairing

## SKILLS

This repository uses a local skills pattern to help AI agents load specialized context only when needed.

Current local skill directory:

- `.agents/skills/*`

Current local skill:

- `pterodactyl-specialist` → focused instructions for Pterodactyl panel usage, hosting workflows, files, databases, backups, schedules, bots, and APIs

Skill usage rule:

- if the topic is about hosting or **Pterodactyl**, load `.agents/skills/pterodactyl-specialist/SKILL.md`

This keeps support and agent workflows selective instead of forcing every answer to carry all hosting knowledge by default.

## DOESN'T RUNS

Do not run `npm test` or `npm start` in this repository.
