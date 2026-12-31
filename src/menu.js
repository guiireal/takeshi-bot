/**
 * Menu do bot
 *
 * @author Dev Gui
 */
import pkg from "../package.json" with { type: "json" };
import { BOT_NAME } from "./config.js";
import { getPrefix } from "./utils/database.js";
import { readMore } from "./utils/index.js";

function menuHeader(prefix) {
  const date = new Date();

  return `╭━━⪩ BEM VINDO! ⪨━━${readMore()}
▢
▢ • ${BOT_NAME}
▢ • Data: ${date.toLocaleDateString("pt-br")}
▢ • Hora: ${date.toLocaleTimeString("pt-br")}
▢ • Prefixo: ${prefix}
▢ • Versão: ${pkg.version}
▢
╰━━─「🪐」─━━`;
}

export function menuMessage(groupJid) {
  const prefix = getPrefix(groupJid);

  return `${menuHeader(prefix)}

╭━━⪩ ADMINISTRATIVO ⪨━━
▢
▢ • ${prefix}menuadmin
▢
╰━━─「🛡️」─━━

╭━━⪩ PRINCIPAL ⪨━━
▢
▢ • ${prefix}attp
▢ • ${prefix}brat
▢ • ${prefix}bratvid
▢ • ${prefix}cep
▢ • ${prefix}exemplosdemensagens
▢ • ${prefix}fakechat
▢ • ${prefix}gerarlink
▢ • ${prefix}info
▢ • ${prefix}level
▢ • ${prefix}meulid
▢ • ${prefix}perfil
▢ • ${prefix}ping
▢ • ${prefix}rank
▢ • ${prefix}rawmessage
▢ • ${prefix}rename
▢ • ${prefix}removebg
▢ • ${prefix}sticker
▢ • ${prefix}stickeraudio
▢ • ${prefix}suporte
▢ • ${prefix}togif
▢ • ${prefix}togifaudio
▢ • ${prefix}toimage
▢ • ${prefix}tomp3
▢ • ${prefix}ttp
▢ • ${prefix}ytsearch
▢
╰━━─「🚀」─━━

╭━━⪩ DIVERSOS ⪨━━
▢
▢ • ${prefix}horoscopo
▢
╰━━─「✨」─━━

╭━━⪩ DOWNLOADS ⪨━━
▢
▢ • ${prefix}facebook
▢ • ${prefix}instagram
▢ • ${prefix}playaudio
▢ • ${prefix}playvideo
▢ • ${prefix}pinterest
▢ • ${prefix}tiktok
▢ • ${prefix}tiktokaudio
▢ • ${prefix}xtwitter
▢ • ${prefix}ytmp3
▢ • ${prefix}ytmp4
▢
╰━━─「🎶」─━━

╭━━⪩ BRINCADEIRAS ⪨━━
▢
▢ • ${prefix}abracar
▢ • ${prefix}beijar
▢ • ${prefix}dado
▢ • ${prefix}jantar
▢ • ${prefix}lutar
▢ • ${prefix}matar
▢ • ${prefix}socar
▢
╰━━─「🎡」─━━

╭━━⪩ GAMES ⪨━━
▢
▢ • ${prefix}tubes
▢
╰━━─「🎮」─━━

╭━━⪩ IA ⪨━━
▢
▢ • ${prefix}claude
▢ • ${prefix}deepseek
▢ • ${prefix}deepseek41
▢ • ${prefix}gemini
▢ • ${prefix}glm
▢ • ${prefix}gpt56luna
▢ • ${prefix}gpt6luna
▢ • ${prefix}hyimage
▢ • ${prefix}iasticker
▢ • ${prefix}qwen37
▢ • ${prefix}qwen38
▢ • ${prefix}recraft
▢ • ${prefix}recraftv2
▢ • ${prefix}transcrever
▢ • ${prefix}tts
▢ • ${prefix}vozbobesponja
▢ • ${prefix}vozbolsonaro
▢ • ${prefix}vozcapitao
▢ • ${prefix}vozcreuza
▢ • ${prefix}vozgoku
▢ • ${prefix}vozisabela
▢ • ${prefix}vozlula
▢ • ${prefix}voznaruto
▢ • ${prefix}vozneymar
▢ • ${prefix}vozpicapau
▢ • ${prefix}vozsasuke
▢ • ${prefix}vozsilviosantos
▢
╰━━─「🚀」─━━

╭━━⪩ CANVAS ⪨━━
▢
▢ • ${prefix}blur
▢ • ${prefix}bolsonaro
▢ • ${prefix}cadeia
▢ • ${prefix}contraste
▢ • ${prefix}espelhar
▢ • ${prefix}gray
▢ • ${prefix}inverter
▢ • ${prefix}naodeagua
▢ • ${prefix}pixel
▢ • ${prefix}rip
▢
╰━━─「❇」─━━`;
}

export function adminMenuMessage(groupJid) {
  const prefix = getPrefix(groupJid);

  return `${menuHeader(prefix)}

╭━━⪩ DONO ⪨━━
▢
▢ • ${prefix}exec
▢ • ${prefix}getgroupid
▢ • ${prefix}off
▢ • ${prefix}on
▢ • ${prefix}setlinkertoken
▢ • ${prefix}setmenugif
▢ • ${prefix}setmenuimage
▢ • ${prefix}setprefix
▢ • ${prefix}setspiderapitoken
▢ • ${prefix}tema
▢
╰━━─「🌌」─━━

╭━━⪩ ADMINS ⪨━━
▢
▢ • ${prefix}abrir
▢ • ${prefix}addautoresponder
▢ • ${prefix}agendarmensagem
▢ • ${prefix}antiaudio (1/0)
▢ • ${prefix}anticall (1/0)
▢ • ${prefix}antidocument (1/0)
▢ • ${prefix}antievent (1/0)
▢ • ${prefix}antigemidao (1/0)
▢ • ${prefix}antiimage (1/0)
▢ • ${prefix}antilink (1/0)
▢ • ${prefix}antilottiesticker (1/0)
▢ • ${prefix}antipayment (1/0)
▢ • ${prefix}antiproduct (1/0)
▢ • ${prefix}antistealth (1/0)
▢ • ${prefix}antisticker (1/0)
▢ • ${prefix}antistickeraudio (1/0)
▢ • ${prefix}antistatusgrupo (1/0)
▢ • ${prefix}antivideo (1/0)
▢ • ${prefix}autoresponder (1/0)
▢ • ${prefix}autosticker (1/0)
▢ • ${prefix}ban
▢ • ${prefix}delete
▢ • ${prefix}deleteautoresponder
▢ • ${prefix}exit (1/0)
▢ • ${prefix}fechar
▢ • ${prefix}hidetag
▢ • ${prefix}legendabv
▢ • ${prefix}legendasaiu
▢ • ${prefix}leveling (1/0)
▢ • ${prefix}limparchat
▢ • ${prefix}linkgrupo
▢ • ${prefix}listautoresponder
▢ • ${prefix}mute
▢ • ${prefix}onlyadmin (1/0)
▢ • ${prefix}promover
▢ • ${prefix}rebaixar
▢ • ${prefix}revelar
▢ • ${prefix}saldo
▢ • ${prefix}unmute
▢ • ${prefix}welcome (1/0)
▢
╰━━─「⭐」─━━`;
}
