import { PREFIX } from "../../../config.js";

export default {
  name: "exemplos-de-mensagens",
  description:
    "Lista todos os exemplos disponíveis de envio de mensagens para desenvolvedores",
  commands: [
    "exemplosdemensagens",
    "exemplos",
    "helpexemplos",
    "exemplodemensagem",
    "exemplodemensagens",
    "enviarexemplos",
    "enviarexemplo",
  ],
  usage: `${PREFIX}exemplosdemensagens`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ sendReply, sendReact, prefix }) => {
    await sendReact("📚");

    await sendReply(
      "*📚 EXEMPLOS DISPONÍVEIS*\n\n" +
        "Use os comandos abaixo para ver exemplos práticos de como usar os meus comandos:\n\n" +

        "*🔊 ÁUDIO*\n" +
        `• \`${prefix}enviaraudiodearquivo\` - Enviar áudio de arquivo local\n` +
        `• \`${prefix}enviaraudiodeurl\` - Enviar áudio de URL\n` +
        `• \`${prefix}enviaraudiodebuffer\` - Enviar áudio de buffer\n\n` +

        "*🖼️ IMAGEM*\n" +
        `• \`${prefix}enviarimagemdearquivo\` - Enviar imagem de arquivo local\n` +
        `• \`${prefix}enviarimagemdeurl\` - Enviar imagem de URL\n` +
        `• \`${prefix}enviarimagemdebuffer\` - Enviar imagem de buffer\n\n` +

        "*📚 ÁLBUM*\n" +
        `• \`${prefix}enviaralbumdearquivo\` - Enviar álbum de imagens de arquivos locais\n` +
        `• \`${prefix}enviaralbumdeurl\` - Enviar álbum de imagens de URLs\n` +
        `• \`${prefix}enviaralbumdebuffer\` - Enviar álbum de imagens de buffers\n\n` +

        "*🎬 VÍDEO*\n" +
        `• \`${prefix}enviarvideodearquivo\` - Enviar vídeo de arquivo local\n` +
        `• \`${prefix}enviarvideodeurl\` - Enviar vídeo de URL\n` +
        `• \`${prefix}enviarvideodebuffer\` - Enviar vídeo de buffer\n\n` +

        "*🎞️ GIF*\n" +
        `• \`${prefix}enviargifdearquivo\` - Enviar GIF de arquivo local\n` +
        `• \`${prefix}enviargifdeurl\` - Enviar GIF de URL\n` +
        `• \`${prefix}enviargifdebuffer\` - Enviar GIF de buffer\n\n` +

        "*🏷️ STICKER*\n" +
        `• \`${prefix}enviarstickerdearquivo\` - Enviar sticker de arquivo local\n` +
        `• \`${prefix}enviarstickerdeurl\` - Enviar sticker de URL\n` +
        `• \`${prefix}enviarstickerdebuffer\` - Enviar sticker de buffer\n` +
        `• \`${prefix}enviarpacotedefigurinhas\` - Enviar pacote de figurinhas\n\n` +

        "*📊 ENQUETE*\n" +
        `• \`${prefix}enviarenquete\` - Enviar enquetes/votações (escolha única ou múltipla)\n\n` +

        "*📍 LOCALIZAÇÃO*\n" +
        `• \`${prefix}enviarlocalizacao\` - Enviar localização\n\n` +

        "*📲 CONTATO*\n" +
        `• \`${prefix}enviarcontato\` - Enviar contato\n\n` +

        "*📄 DOCUMENTO*\n" +
        `• \`${prefix}enviardocumentodearquivo\` - Enviar documento de arquivo local\n` +
        `• \`${prefix}enviardocumentodeurl\` - Enviar documento de URL\n` +
        `• \`${prefix}enviardocumentodebuffer\` - Enviar documento de buffer\n\n` +

        "*💬 TEXTO E RESPOSTAS*\n" +
        `• \`${prefix}enviartexto\` - Enviar texto (com/sem menção)\n` +
        `• \`${prefix}enviarresposta\` - Responder mensagens (com/sem menção)\n` +
        `• \`${prefix}enviarreacoes\` - Enviar reações (emojis)\n` +
        `• \`${prefix}enviarmensagemeditada\` - Enviar mensagens editadas\n` +
        `• \`${prefix}enviarmensagemagendada\` - Agendar e cancelar mensagens\n\n` +

        "*📊 DADOS E METADADOS*\n" +
        `• \`${prefix}obterdadosgrupo\` - Obter dados do grupo (nome, dono, participantes)\n` +
        `• \`${prefix}obtermetadadosmensagem\` - Obter metadados da mensagem\n` +
        `• \`${prefix}obternomedeusuario\` - Consultar nome de usuário (@username)\n` +
        `• \`${prefix}funcoesgrupo\` - Funções utilitárias de grupo (demonstração)\n` +
        `• \`${prefix}rawmessage\` - Obter dados brutos da mensagem\n\n` +

        "*🎠 CARROSSEL (CARDS)*\n" +
        `• \`${prefix}enviarcarrossel\` - Enviar mensagem em formato carrossel (cards)\n\n` +

        "*🔘 BOTÕES E LISTAS*\n" +
        `• \`${prefix}enviarbotoes\` - Enviar mensagens com botões simples, templates e interativos\n` +
        `• \`${prefix}enviarwebview\` - Abrir a Spider API no navegador ou dentro do WhatsApp\n` +
        `• \`${prefix}enviarlista\` - Enviar mensagem em formato de lista\n` +
        `• \`${prefix}exemplogatilho <parâmetro>\` - Receber o clique de botões e listas\n\n` +

        "*🧩 RICH RESPONSE*\n" +
        `• \`${prefix}enviartextocolorido\` - Enviar texto destacado/colorido em rich response\n` +
        `• \`${prefix}enviarcodigo\` - Enviar bloco de código em rich response\n` +
        `• \`${prefix}enviartabela\` - Enviar tabela em rich response\n` +
        `• \`${prefix}enviarreels\` - Enviar reels em rich response\n` +
        `• \`${prefix}enviarlatex\` - Enviar fórmula LaTeX em rich response\n\n` +

        "*🎯 COMO USAR*\n\n" +
        "1️⃣ Execute qualquer comando da lista acima\n" +
        "2️⃣ Observe o comportamento prático\n" +
        "3️⃣ Veja o código fonte em `/src/commands/member/exemplos/`\n" +
        "4️⃣ Use como base para seus próprios comandos\n\n" +
        "*💡 Dica:* Todos os exemplos incluem explicações detalhadas e casos de uso!\n\n" +

        "*📝 FUNÇÕES DISPONÍVEIS*\n\n" +
        "Veja o arquivo `@types/index.d.ts` para documentação completa de todas as funções disponíveis com exemplos de código!",
    );
  },
};
