# 🤖 Takeshi Bot

![Takeshi Bot](./assets/images/takeshi-bot.png)

[![Version](https://img.shields.io/badge/Vers%C3%A3o-9.3.0-blue)](https://github.com/guiireal/takeshi-bot)
[![Tests](https://github.com/guiireal/takeshi-bot-private/actions/workflows/test.yml/badge.svg)](https://github.com/guiireal/takeshi-bot-private/actions/workflows/test.yml)

> Base para bots de WhatsApp multifuncional com diversos comandos prontos.

[![Node.js](https://img.shields.io/badge/Node.js-26-green?logo=node.js)](https://nodejs.org/en)
[![Baileys](https://img.shields.io/badge/Baileys-7.4.0-green?logo=whatsapp)](https://baileys.wiki/)
[![FFMPEG](https://img.shields.io/badge/FFMPEG-Latest-orange?logo=ffmpeg)](https://ffmpeg.org/)
[![Spider X API](https://img.shields.io/badge/Spider_X-API-green?logo=api)](https://api.spiderx.com.br)

## Desenvolvida do zero, no vídeo

[CRIANDO UM BOT DE WHATSAPP DO ZERO (GUIA DEFINITIVO) - BASE COMPLETA + 6 COMANDOS - JAVASCRIPT](https://youtu.be/6zr2NYIYIyc)

![Logger](./assets/images/logger.png)

## 📋 Sumário

1. [Idiomas Disponíveis](#-acesse-o-takeshi-bot-em-outros-idiomas)
2. [Atenção](#-atenção)
3. [Sobre o Projeto](#sobre-este-projeto)
4. [Instalação](#instalação-no-termux)
    - [No Termux](#instalação-no-termux)
    - [Nas principais hosts do Brasil](#instalação-nas-principais-hosts-do-brasil)
    - [No Windows](#instalação-no-windows)
    - [Em VPS (Debian/Ubuntu)](#instalação-em-vps-debianubuntu)
5. [Diagrama de conexão](#diagrama-de-conexão)
6. [Alguns comandos necessitam de API](#alguns-comandos-necessitam-de-api)
7. [Funcionalidades](#funcionalidades-gerais)
    - [Funcionalidades gerais](#funcionalidades-gerais)
8. [Auto responder](#auto-responder)
9. [Menu do bot](#onde-fica-o-menu-do-bot)
10. [Mensagens de boas vindas](#onde-modifico-a-mensagem-de-boas-vindas-e-quando-alguém-sai-do-grupo)
11. [Diagrama de como os comandos funcionam](#diagrama-de-como-os-comandos-funcionam)
12. [Diagrama de como funcionam os middlewares](#diagrama-de-como-funcionam-os-middlewares-interceptadores-de-recepção-e-saída)
13. [Custom Middleware - Personalize o bot sem modificar arquivos principais](#custom-middleware---personalize-o-bot-sem-modificar-arquivos-principais)
14. [Estrutura de pastas](#estrutura-de-pastas)
15. [Atualizar o bot](#atualizar-o-bot)
16. [Testes](#testes)
17. [Erros comuns](#erros-comuns)
18. [Inscreva-se no canal](#inscreva-se-no-canal)
19. [Contribuindo com o projeto](#contribuindo-com-o-projeto)
20. [Licença](#licença)

## 🌐 Acesse o Takeshi Bot em outros idiomas

- 🇪🇸 [**Versión en Español**](https://github.com/guiireal/takeshi-bot-espanol)

## ⚠ Atenção

Nós não prestamos suporte gratuíto caso você tenha adquirido esta base com terceiros e tenha pago por isso.
Este bot sempre foi e sempre será **gratuíto**.
Caso você tenha pago para utilizar este bot, do jeito que ele está hoje, saiba que você **foi enganado**.
Nós não temos vínculo nenhum com terceiros e não nos responsabilizamos por isso, também não prestamos suporte nessas condições.
Os únicos recursos pagos deste bot são pertencentes à [https://api.spiderx.com.br](https://api.spiderx.com.br), nossa API oficial.

## Sobre este projeto

Este projeto não possui qualquer vínculo oficial com o WhatsApp. Ele foi desenvolvido de forma independente para interações automatizadas por meio da plataforma.

Não nos responsabilizamos por qualquer uso indevido deste bot. É de responsabilidade exclusiva do usuário garantir que sua utilização esteja em conformidade com os termos de uso do WhatsApp e a legislação vigente.

## Instalação no Termux (novo vídeo tutorial: [https://youtu.be/-yjn1Xe3ltg](https://youtu.be/-yjn1Xe3ltg))

1 - Abra o Termux e execute os comandos abaixo.

_Não tem o Termux? [Clique aqui e baixe a última versão](https://www.mediafire.com/file/wxpygdb9bcb5npb/Termux_0.118.3_Dev_Gui.apk) ou [clique aqui e baixe versão da Play Store](https://play.google.com/store/apps/details?id=com.termux) caso a versão do MediaFire anterior não funcione._

```sh
pkg upgrade -y && pkg update -y && pkg install git nodejs-lts ffmpeg -y
```

O `nodejs-lts` do Termux é o Node.js 26.

Se o comando `node -v` mostrar uma versão inferior à 26, instale o Node.js assim:

```sh
pkg install nodejs -y
```

2 - Habilite o acesso da pasta storage, no termux.

```sh
termux-setup-storage
```

3 - Entre na pasta `~/storage`

```sh
cd ~/storage
```

4 - Clone o repositório.

```sh
git clone https://github.com/guiireal/takeshi-bot.git
```

5 - Entre na pasta que foi clonada.

```sh
cd takeshi-bot
```

6 - Habilite permissões de leitura e escrita (faça apenas 1x esse passo).

```sh
chmod -R 755 ./*
```

7 - Instale as dependências do projeto.

```sh
npm install
```

8 - Execute o bot.

```sh
npm start
```

9 - Insira o número de telefone e pressione `enter`.

10 - Informe o código que aparece no termux, no seu WhatsApp, [assista aqui, caso não encontre essa opção](https://youtu.be/6zr2NYIYIyc?t=5395).

11 - Aguarde 10 segundos, depois digite `CTRL + C` para parar o bot.

Depois, Configure o arquivo `config.js` que está dentro da pasta `src`.

```js
// Prefixo padrão dos comandos.
export const PREFIX = "/";

// Emoji do bot (mude se preferir).
export const BOT_EMOJI = "🤖";

// Nome do bot (mude se preferir).
export const BOT_NAME = "Takeshi Bot";

// LID do bot (no caso, o que você rodará o bot).
// Para obter o LID do bot, use o comando <prefixo>lid respondendo em cima de uma mensagem do número do bot
// Troque o <prefixo> pelo prefixo do bot (ex: /lid).
export const BOT_LID = "12345678901234567890@lid";

// LID do dono do bot (no caso, o seu!).
// Para obter o LID do dono do bot, use o comando <prefixo>meu-lid
// Troque o <prefixo> pelo prefixo do bot (ex: /meu-lid).
export const OWNER_LID = "12345678901234567890@lid";
```

13 - Inicie o bot novamente.

```sh
npm start
```

## Instalação nas principais hosts do Brasil

As principais hosts já oferecem o Takeshi como **bot padrão**, não sendo necessário nenhuma instalação manual!

**Hosts suportadas**:

| Bronxys | NexFuture | Speed Cloud |
|---------|-----------|-------------|
| [Grupo oficial](https://chat.whatsapp.com/FD4JyTGRIc33rCYAvrmAON) | [Grupo oficial](https://chat.whatsapp.com/Fl5FzZQC00J5CZp07AZVwQ?mode=r_c) | [Grupo oficial](https://chat.whatsapp.com/HsZDn6DJrx34z5lbNbNB2M) |
| [![Bronxys](./assets/images/bronxys.png)](https://bronxyshost.com/) | [![NexFuture](./assets/images/nexfuture.png)](https://nexfuture.com.br/) | [![Speed Cloud](./assets/images/speed-cloud.png)](https://speedhosting.cloud/) |

| TED Host | Cebolinha Host | Lumina Cloud |
|----------|----------------|--------------|
| [Grupo oficial](https://chat.whatsapp.com/LfxKI4JLx2t5RlGqAiIW3j?s=cl&p=a&iam=2) | [Grupo oficial](https://chat.whatsapp.com/CCf2Pw9guan12orwGg0TqC?mode=gi_t) | [Grupo oficial](https://chat.whatsapp.com/DRfvf9SfekaAAFCIR8lGbj) |
| [![TED Host](./assets/images/ted-host.png)](https://loja.tedhost.com.br/) | [![Cebolinha Host](./assets/images/cebolinha-host.jpeg)]( https://dash.cebolinhahost.com) | [![Lumina Cloud](./assets/images/lumina-logo.png)](https://loja.luminacloud.space/) |

| Raikken Host | LordeHost | Jexa for Developers |
|--------------|-----------|---------------------|
| [Grupo oficial](https://chat.whatsapp.com/F3eDTxXvmM62ITuO38jg8H?s=cl&p=a&iam=2) | [Grupo oficial](https://chat.whatsapp.com/HoCpZI8d4SIJRMHeK7eG6S) | [Grupo oficial](https://chat.whatsapp.com/EDWFGZVri3gEaW2HJxK4YV) |
| [![Raikken](./assets/images/raikken-host.png)](https://painel.raikken.com.br) | [![LordeHost](./assets/images/lordehost.jpeg)](https://lordehost.com.br) | [![Jexa for Developers](./assets/images/jexa-for-developers.png)](https://devs.jexa.lat/) |

## Instalação no Windows

1 - Abra o PowerShell como administrador.

Clique com o botão direito no menu iniciar, escolha `Terminal (Admin)` ou `Windows PowerShell (Admin)`.

2 - Instale o Git, Node.js 26.x.x ou superior e FFmpeg.

Se você usa Windows 10 ou Windows 11 com `winget`, execute:

```sh
winget install --id Git.Git -e
winget install --id OpenJS.NodeJS -e
winget install --id Gyan.FFmpeg -e
```

Se algum comando acima não funcionar, instale manualmente:

- Git: [https://git-scm.com/downloads/win](https://git-scm.com/downloads/win)
- Node.js 26.x.x ou superior: [https://nodejs.org/en](https://nodejs.org/en)
- FFmpeg: [https://ffmpeg.org/download.html](https://ffmpeg.org/download.html)

3 - Feche e abra o PowerShell novamente para atualizar o PATH.

4 - Verifique se o Node.js, npm, Git e FFmpeg foram instalados.

```sh
node -v
npm -v
git --version
ffmpeg -version
```

O comando `node -v` deve exibir uma versão `v26.x.x`.

5 - Escolha uma pasta para colocar os arquivos do bot.

No exemplo abaixo, vamos usar a Área de Trabalho:

```sh
cd $env:USERPROFILE\Desktop
```

6 - Clone o repositório.

```sh
git clone https://github.com/guiireal/takeshi-bot.git
```

7 - Entre na pasta clonada.

```sh
cd takeshi-bot
```

8 - Instale as dependências.

```sh
npm install
```

9 - Execute o bot.

```sh
npm start
```

10 - Na **primeira instalação**, o bot abre um assistente no terminal:

1. **Tipo de base**
   - `1` Base limpa (só pastas `owner` / `admin` / `member` + comando `ping`)
   - `2` Base completa (com todos os comandos)
2. Se escolher a base completa:
   - Configurar **Spider X API** (`1` Sim / `2` Não) — token em [https://api.spiderx.com.br](https://api.spiderx.com.br)
   - Configurar **Linker** (`1` Sim / `2` Não) — chave em [https://linker.devgui.dev](https://linker.devgui.dev)
3. Depois disso, informe o **número do bot** para pareamento.

Digite o número **exatamente** como está no WhatsApp (com DDI).  
Não adicione o 9º dígito em números que não sejam de SP ou RJ.

Tokens e chaves ficam em `database/config.json` (também dá para mudar depois com `=set-spider-api-token` e `=set-linker-token`).

11 - Informe o **código de pareamento** (aparece em amarelo no terminal) no WhatsApp.

No WhatsApp, vá em `dispositivos conectados`, clique em `conectar dispositivo` e depois em `Conectar com número de telefone`.

12 - Aguarde a conexão. Se precisar, digite `CTRL + C` no terminal para parar o bot e ajuste `src/config.js` (nome, prefixo, LIDs, etc.).

13 - Inicie o bot novamente.

```sh
npm start
```

## Instalação em VPS (Debian/Ubuntu)

1 - Abra um novo terminal e execute os seguintes comandos.

```sh
sudo apt update && sudo apt upgrade && sudo apt-get update && sudo apt-get upgrade && sudo apt install ffmpeg
```

2 - Instale o `curl` se não tiver.

```sh
sudo apt install curl
```

3 - Instale o `git` se não tiver.

```sh
sudo apt install git
```

4 - Instale o NVM.

```sh
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
```

5 - Atualize o source do seu ambiente

```sh
source ~/.bashrc
```

6 - Instale a versão 26 mais recente do node.js.

```sh
nvm install 26
```

7 - Verifique se a versão foi instalada e está ativa.

```sh
node -v # Deve exibir a versão 26
```

8 - Verifique se o npm foi instalado junto.

```sh
npm -v # Deverá exibir a versão do npm
```

9 - Instale o PM2 (recomendado).

```sh
npm install pm2 -g
```

10 - Clone o repositório do bot onde você desejar.

```sh
git clone https://github.com/guiireal/takeshi-bot.git
```

11 - Entre na pasta clonada.

```sh
cd takeshi-bot
```

12 - Instale as dependências do projeto.

```sh
npm install
```

13 - Digite o seguinte comando.

```sh
npm start
```

14 - Na **primeira instalação**, complete o assistente no terminal:

1. Base limpa (`1`) ou base completa (`2`)
2. Se base completa: configurar Spider X e Linker (opcional)
3. Número do bot para pareamento

Digite o número **exatamente** como está no WhatsApp (com DDI).  
Não adicione o 9º dígito em números que não sejam de SP ou RJ.

![tutorial-vps-1](./assets/images/tutorial-vps-1.png)

15 - Conecte o bot no PM2

```sh
pm2 start npm --name "takeshi-bot" -- start
```

16 - O bot exibirá um **código de pareamento** (em amarelo) que deve ser colocado em `dispositivos conectados` no seu WhatsApp.

![tutorial-vps-2](./assets/images/tutorial-vps-2.png)

17 - Vá em `dispositivos conectados` no seu WhatsApp.

![tutorial-vps-3](./assets/images/tutorial-vps-3.png)

18 - Clique em `conectar dispositivo`

![tutorial-vps-4](./assets/images/tutorial-vps-4.png)

19 - No canto inferior, clique em `Conectar com número de telefone`

![tutorial-vps-5](./assets/images/tutorial-vps-5.png)

20 - Coloque o **código de pareamento** que você recebeu no terminal, que foi feito no passo `16`.

![tutorial-vps-6](./assets/images/tutorial-vps-6.png)

21 - Após isso, no terminal que ficou parado, ele deve exibir que **foi conectado com sucesso**

![tutorial-vps-7](./assets/images/tutorial-vps-7.png)

22 - Digite `CTRL + C` para parar o bot.

23 - Agora inicie ele pelo `PM2`, executando o seguinte código abaixo.

```sh
pm2 start npm --name "takeshi-bot" -- start
```

![tutorial-vps-8](./assets/images/tutorial-vps-8.png)

24 - Aguarde 10 segundos, depois digite `CTRL + C` para parar o bot.

Depois, Configure o arquivo `config.js` que está dentro da pasta `src`.

```js
// Prefixo padrão dos comandos.
export const PREFIX = "/";

// Emoji do bot (mude se preferir).
export const BOT_EMOJI = "🤖";

// Nome do bot (mude se preferir).
export const BOT_NAME = "Takeshi Bot";

// LID do bot (no caso, o que você rodará o bot).
// Para obter o LID do bot, use o comando <prefixo>lid respondendo em cima de uma mensagem do número do bot
// Troque o <prefixo> pelo prefixo do bot (ex: /lid).
export const BOT_LID = "12345678901234567890@lid";

// LID do dono do bot (no caso, o seu!).
// Para obter o LID do dono do bot, use o comando <prefixo>meu-lid
// Troque o <prefixo> pelo prefixo do bot (ex: /meu-lid).
export const OWNER_LID = "12345678901234567890@lid";
```

Lembre-se de trocar os números acima pelos seus números, obviamente e tbm ver se o seu prefixo é a barra /.

25 - Por fim, teste o bot!

![tutorial-vps-9](./assets/images/tutorial-vps-9.png)

## Diagrama de conexão

```mermaid
%%{init: {
  "theme": "dark",
  "themeVariables": {
    "background": "#0d1117",
    "mainBkg": "#161b22",
    "primaryColor": "#1f6feb",
    "primaryTextColor": "#ffffff",
    "primaryBorderColor": "#8b949e",
    "secondaryColor": "#238636",
    "tertiaryColor": "#9e6a03",
    "lineColor": "#8b949e",
    "textColor": "#ffffff",
    "actorBkg": "#21262d",
    "actorBorder": "#8b949e",
    "actorTextColor": "#ffffff",
    "actorLineColor": "#8b949e",
    "signalColor": "#e6edf3",
    "signalTextColor": "#ffffff",
    "labelBoxBkgColor": "#21262d",
    "labelBoxBorderColor": "#8b949e",
    "labelTextColor": "#ffffff",
    "loopTextColor": "#ffffff",
    "noteBkgColor": "#21262d",
    "noteTextColor": "#ffffff",
    "noteBorderColor": "#8b949e",
    "activationBkgColor": "#1f6feb",
    "activationBorderColor": "#58a6ff",
    "sequenceNumberColor": "#ffffff"
  }
}}%%
sequenceDiagram
    autonumber
    participant Dev as 👨‍💻 Você
    participant Bot as 🤖 Takeshi Bot
    participant WA as 💬 WhatsApp

    Note over Dev,WA: 🚀 COMO O BOT CONECTA NO WHATSAPP

    %% ========== PRIMEIRA VEZ ==========
    rect rgba(56, 139, 253, 0.12)
        Note over Dev,WA: 🆕 Primeira vez rodando o bot

        Dev->>Bot: npm start
        Bot->>Dev: Digite o número do bot
        Dev->>Bot: 5511999999999

        Bot->>WA: Pede código de pareamento
        WA-->>Bot: Retorna código (ex: 1234-5678)
        Bot->>Dev: 🔑 Mostra código: 1234-5678

        Note over Dev: Abra o WhatsApp no celular<br/>Vá em Aparelhos Conectados<br/>Clique em Conectar Aparelho<br/>Digite o código mostrado

        Dev->>WA: ✅ Código confirmado no celular
        WA->>Bot: Conexão autorizada
        Bot->>Bot: Salva credenciais

        Note over Bot: ✅ BOT CONECTADO<br/>Agora ele vai conectar<br/>automaticamente sempre
    end

    %% ========== PRÓXIMAS VEZES ==========
    rect rgba(63, 185, 80, 0.12)
        Note over Dev,WA: 🔄 Nas próximas vezes

        Dev->>Bot: npm start
        Bot->>Bot: Carrega credenciais salvas
        Bot->>WA: Conecta automaticamente
        WA-->>Bot: ✅ Conectado

        Note over Bot: ✅ PRONTO<br/>Bot já está online<br/>e aguardando mensagens
    end

    %% ========== RESUMO ==========
    rect rgba(210, 153, 34, 0.12)
        Note over Dev,WA: 📝 RESUMO SIMPLES
        Note over Dev,WA: 1️⃣ Primeira vez: npm start → número → código → confirma no celular<br/>2️⃣ Próximas vezes: npm start → conecta sozinho<br/>3️⃣ Credenciais salvas em: assets/auth/baileys/
    end
```

## Alguns comandos necessitam de API

Na **primeira instalação** (base completa), o assistente já pergunta se você quer configurar Spider X e Linker.

Você também pode configurar depois:

- Pelo WhatsApp (dono): `=set-spider-api-token` e `=set-linker-token`
- Em `database/config.json` (`spider_api_token` e `linker_api_key`)
- Como fallback, em `src/config.js`:

```js
export const SPIDER_API_TOKEN = "seu_token_aqui";
export const LINKER_API_KEY = "seu_token_aqui";
```

Spider X API: [https://api.spiderx.com.br](https://api.spiderx.com.br)  
Linker (canvas / gerar-link): [https://linker.devgui.dev](https://linker.devgui.dev)

Prioridade de leitura: valor em `database/config.json` → fallback de `src/config.js`.

## Funcionalidades gerais

| Função | Contexto | Requer a Spider X API? |
| ------------ | --- | --- |
| Alterar imagem do bot | Dono | ❌ |
| Alterar token Linker | Dono | ❌ |
| Alterar token Spider X | Dono | ❌ |
| Desligar o bot no grupo | Dono | ❌ |
| Executar comandos de infra | Dono | ❌ |
| Ligar o bot no grupo | Dono | ❌ |
| Modificar o prefixo por grupo | Dono | ❌ |
| Obter o ID do grupo | Dono | ❌ |
| Tema do chat do grupo | Dono | ❌ |
| Abrir grupo | Admin | ❌ |
| Advertir | Admin | ❌ |
| Agendar mensagem | Admin | ❌ |
| Anti audio | Admin | ❌ |
| Anti documento | Admin | ❌ |
| Anti evento | Admin | ❌ |
| Anti gemidão | Admin | ❌ |
| Anti ligação | Admin | ❌ |
| Anti imagem | Admin | ❌ |
| Anti link | Admin | ❌ |
| Anti lottie sticker | Admin | ❌ |
| Anti pagamento | Admin | ❌ |
| Anti produto | Admin | ❌ |
| Anti status grupo | Admin | ❌ |
| Anti sticker | Admin | ❌ |
| Anti sticker audio | Admin | ❌ |
| Anti video | Admin | ❌ |
| Banir membros | Admin | ❌ |
| Bloquear número no WhatsApp | Admin | ❌ |
| Excluir mensagens | Admin | ❌ |
| Fechar grupo | Admin | ❌ |
| Gestão de mensagens do auto-responder | Admin | ❌ |
| Ligar/desligar auto responder | Admin | ❌ |
| Definir mensagem de boas vindas | Admin | ❌ |
| Definir mensagem de saída | Admin | ❌ |
| Ligar/desligar boas vindas | Admin | ❌ |
| Ligar/desligar níveis e ranking | Admin | ❌ |
| Ligar/desligar saída de grupo | Admin | ❌ |
| Limpar chat | Admin | ❌ |
| Marcar ausência (AFK) | Admin | ❌ |
| Marcar todos | Admin | ❌ |
| Mudar nome do grupo | Admin | ❌ |
| Mute/unmute | Admin | ❌ |
| Obter o link do grupo | Admin | ❌ |
| Reativar advertência | Admin | ❌ |
| Remover advertência | Admin | ❌ |
| Revelar texto, imagem, vídeo e áudio | Admin | ❌ |
| Somente admins | Admin | ❌ |
| Ver saldo da Spider X API | Admin | ✅ |
| Borrar imagem | Membro | ❌ |
| Brat (imagem com texto) | Membro | ✅ |
| Bratvid | Membro | ✅ |
| Busca CEP | Membro | ❌ |
| Canvas Bolsonaro | Membro | ✅ |
| Canvas cadeia | Membro | ✅ |
| Canvas inverter | Membro | ✅ |
| Canvas não dê nem água | Membro | ✅ |
| Canvas RIP | Membro | ✅ |
| Claude Haiku 5.5 | Membro | ✅ |
| Comandos de diversão/brincadeiras | Membro |❌ |
| Consultar nome de usuário (@username) | Membro | ❌ |
| Deepseek V4 Flash | Membro | ✅ |
| DeepSeek V4.1 Flash | Membro | ✅ |
| Envio de botões | Membro | ❌ |
| Envio de listas | Membro | ❌ |
| Envio de mensagem agendada | Membro | ❌ |
| Envio de pacote de figurinhas | Membro | ❌ |
| Espelhar imagem | Membro | ❌ |
| Facebook download | Membro | ✅ |
| Fake chat | Membro | ❌ |
| Figurinha animada para GIF | Membro | ✅ |
| Figurinha com áudio para vídeo MP4 com som | Membro | ✅ |
| Figurinha de texto animada | Membro | ✅ |
| GPT-5.6 Luna | Membro | ✅ |
| GPT-6 Luna | Membro | ✅ |
| Gerar link | Membro | ❌* |
| Geração de imagens com IA | Membro | ✅ |
| GLM 5.3 Flash | Membro | ✅ |
| Google Gemini | Membro | ✅ |
| Horóscopo semanal | Membro | ✅ |
| Imagem IA Recraft V4.1 Flash | Membro | ✅ |
| Imagem IA Recraft V4.1 Flash V2 | Membro | ✅ |
| Imagem IA Tencent Hy Image 3.5 | Membro | ✅ |
| Imagem com contraste | Membro | ❌ |
| Imagem pixelada | Membro | ❌ |
| Imagem preto/branco | Membro | ❌ |
| Informações de um comando | Membro | ❌ |
| Instagram download | Membro | ✅ |
| Jogo Tubes (Web View) | Membro | ❌ |
| Nível e ranking do grupo | Membro | ❌ |
| Ping | Membro | ❌ |
| Pinterest download | Membro | ✅ |
| Play vídeo | Membro | ✅ |
| Play áudio | Membro | ✅ |
| Qwen3.7 Flash | Membro | ✅ |
| Qwen3.8 Flash | Membro | ✅ |
| Remover fundo de imagem | Membro | ✅ |
| Renomear figurinha | Membro | ❌ |
| Sticker IA  | Membro | ✅ |
| Sticker para imagem | Membro | ❌ |
| Sticker | Membro | ❌ |
| Sticker com áudio | Membro | ✅ |
| TikTok audio download | Membro | ✅ |
| TikTok video download | Membro | ✅ |
| Transcrever áudio | Membro | ✅ |
| TTS | Membro | ✅ |
| Voz do Bob Esponja | Membro | ✅ |
| Voz do Bolsonaro | Membro | ✅ |
| Voz do Capitão Nascimento | Membro | ✅ |
| Voz da Creuza | Membro | ✅ |
| Voz do Goku | Membro | ✅ |
| Voz da Isabela | Membro | ✅ |
| Voz do Lula | Membro | ✅ |
| Voz do Naruto | Membro | ✅ |
| Voz do Neymar | Membro | ✅ |
| Voz do Pica-pau | Membro | ✅ |
| Voz do Sasuke | Membro | ✅ |
| Voz do Silvio Santos | Membro | ✅ |
| X/Twitter download | Membro | ✅ |
| YT MP3 | Membro | ✅ |
| YT MP4 | Membro | ✅ |
| YT search | Membro | ✅ |

*Para gerar links, é necessária uma chave do Linker ou um token da Spider X API.

### Tema do chat do grupo

Somente o dono do bot ou o dono do grupo podem usar `/tema` (aliases: `/temachat` e `/chattheme`). O bot precisa ser admin do grupo, senão o WhatsApp não aplica o tema.

- `/tema Royal-Blue` aplica um tema padrão do WhatsApp.
- Envie ou responda uma imagem com `/tema` para usá-la como papel de parede. Também dá para combinar: `/tema Pink` na legenda da imagem.
- Sem argumentos e sem imagem, o bot lista os temas disponíveis.
- Se o tema não aplicar, dá para testar outro formato de envio com `--simples`, `--puro` ou `--padrao` (ex.: `/tema Pink --puro`). Sem flag, o bot usa o formato `--original`.

Temas: `Brown`, `Charcoal-Green`, `Cream`, `Dark-Cerulean`, `Default`, `Default-Blue@Minimal`, `Default-Mono@Minimal`, `Dune-Mono`, `Emerald`, `Lemon`, `Lime`, `Merino-Teal`, `Pearl-Indigo`, `Pearl-Indigo@Minimal`, `Persian-Plum`, `Pink`, `Red`, `Royal-Blue`, `Sky-Blue@Minimal`, `Sunrise-Orange`, `Sunset-Orange`, `Tyrian-Purple`, `Warm-Yellow` e `WhatsApp-Green`. Quase todos também têm a versão `@Tonal` (ex.: `Pink@Tonal`). Fora os temas padrão, alguns são de teste beta do WhatsApp e podem não aparecer em todos os aparelhos.

A imagem deve ser JPEG, PNG ou WebP de até 5 MB. Créditos: a base deste recurso foi feita por **Alves io (Dev)**, e a correção do envio na 9.1.2 por **Shiiro**.

### Figurinha com áudio

Use `/stickeraudio` ou `/audiosticker` com o prefixo do seu grupo:

- Envie uma imagem com a legenda `/stickeraudio Evidências` para buscar pelo nome ou `/stickeraudio https://youtu.be/mW8o_WDL91o` para usar o áudio desse vídeo. Os mesmos comandos funcionam ao responder a uma figurinha e usam os primeiros 10 segundos da música.
- Para usar um áudio já enviado no WhatsApp, responda a ele com a imagem ou o vídeo e apenas `/stickeraudio` na legenda; no vídeo, o áudio respondido substitui o som original (só os primeiros 10 segundos são usados). Sem nome ou link, a imagem precisa responder a um áudio.
- Envie ou responda a um vídeo com som usando `/stickeraudio` para criar uma figurinha animada com o áudio do vídeo. Vídeos com mais de 10 segundos são cortados: ficam os primeiros 10.

A figurinha com áudio toca no Android, no iPhone e no WhatsApp Web.

Somente a busca ou o download de músicas do YouTube requer a Spider X API. Os demais modos não precisam da API. Áudios e vídeos de visualização única não são aceitos neste comando.

### Figurinha com áudio para vídeo MP4

Responda a uma figurinha com áudio (estática ou animada) com `/togifaudio` e o prefixo do seu grupo. O bot envia a figurinha para a Spider X API, baixa o GIF gerado e junta o áudio original com ffmpeg. O resultado é enviado como vídeo MP4 com som, não como GIF mudo: o visual se repete até o áudio terminar.

O áudio é recuperado internamente da figurinha, sem precisar de outro download. Se a figurinha citada não tiver o campo de áudio (o WhatsApp costuma removê-lo da citação), o bot usa o áudio guardado em cache quando a figurinha chegou. Por isso, responda à figurinha logo após ela chegar: o cache guarda o áudio por até 30 minutos, com no máximo 300 entradas. Este comando requer a Spider X API.

### Anti-gemidão

Apaga figurinhas com áudio cujo som bate com um gemidão cadastrado. As outras figurinhas com áudio continuam (para apagar todas, use `/anti-sticker-audio 1`).

1. Instale o [sonik](https://github.com/Irithell/sonik) **v0.3.3** e o `fpcalc` **1.6 ou mais novo** (Chromaprint). O `ffmpeg` o bot já usa. O bot procura os dois primeiro na pasta `bin/` dele e depois no PATH do sistema.

   Use os binários **`-managed`** da release: neles o `sonik update` não acessa a internet, então o binário só muda quando você trocar o arquivo. A v0.3.3 foi recompilada a partir do código-fonte e bateu byte a byte com esses binários.

   **Windows**

   - No terminal: `winget install AcoustID.Chromaprint` (instala o `fpcalc`).
   - Baixe o `sonik-windows-amd64-managed.exe` da [release v0.3.3](https://github.com/Irithell/sonik/releases/tag/v0.3.3), renomeie para `sonik.exe` e coloque na pasta `bin/` do bot (crie a pasta se não existir).
   - Feche e abra o terminal antes de iniciar o bot.

   **Termux**

   ```sh
   pkg install tur-repo
   pkg install sonik
   sonik version
   ```

   O pacote já traz o `fpcalc` 1.6.2 e é compilado do código-fonte em modo `managed`. O `sonik version` deve mostrar `v0.3.3`. Para atualizar, use `pkg upgrade sonik`.

   **VPS (Debian/Ubuntu)**

   Rode um comando por vez. Em VPS ARM, troque `x86_64` por `arm64` e `amd64` por `arm64`.

   ```sh
   cd /tmp
   C=https://github.com/acoustid/chromaprint/releases/download/v1.6.2
   curl -fsSLO $C/chromaprint-fpcalc-1.6.2-linux-x86_64.tar.gz
   tar xzf chromaprint-fpcalc-1.6.2-linux-x86_64.tar.gz
   sudo mv chromaprint-fpcalc-1.6.2-linux-x86_64/fpcalc /usr/local/bin/
   S=https://github.com/Irithell/sonik/releases/download/v0.3.3
   curl -fsSLo sonik $S/sonik-linux-amd64-managed
   sha256sum sonik
   chmod +x sonik && sudo mv sonik /usr/local/bin/
   ```

   O `sha256sum` deve mostrar `c917a511b53183e0f894880906b9b59e13a9702f627176c8a80a79649d60e404` (amd64) ou `ff06fea6d3f25a0d6ada556dbe0fc768ea87463c0298b12af8a7dd66ccc18263` (arm64). Não use o `fpcalc` do `apt` (`libchromaprint-tools`): até a versão 1.5 ele falha com `Error decoding audio frame (End of file)`.

   **Hosts (Pterodactyl e similares, sem acesso root)**

   - No seu computador, baixe o [`sonik-linux-amd64-managed`](https://github.com/Irithell/sonik/releases/download/v0.3.3/sonik-linux-amd64-managed) e o [`chromaprint-fpcalc-1.6.2-linux-x86_64.tar.gz`](https://github.com/acoustid/chromaprint/releases/download/v1.6.2/chromaprint-fpcalc-1.6.2-linux-x86_64.tar.gz). Extraia o `.tar.gz` (o Windows 10+ abre com `tar -xzf` no terminal ou com o 7-Zip).
   - Renomeie o `sonik-linux-amd64-managed` para `sonik` (sem extensão) e envie ele e o `fpcalc` para a pasta `bin/` do bot, pelo gerenciador de arquivos do painel ou por SFTP.
   - Reinicie o bot. Ele mesmo dá a permissão de execução aos dois arquivos.

   **Já usava a v0.2.4?** Troque só o binário `sonik` (o `fpcalc` continua valendo). A v0.2.4 continua funcionando, mas a v0.3.3 informa quanto do áudio bateu (`coverage`) e o bot usa isso para não apagar uma figurinha que só tem um trecho curto parecido.
2. Um admin liga no grupo com `/anti-gemidao 1`.

Os gemidões conhecidos já vêm em `assets/sonik/gemidao.json` (só as impressões digitais, não o áudio) e chegam pelas atualizações do bot. O bot reconhece o mesmo áudio (cortado, comprimido ou com tom alterado), não qualquer áudio parecido. Admins e o dono não são afetados, como nos outros anti.

### Níveis e ranking

Com `/leveling 1`, um admin liga os níveis no grupo. Cada membro ganha 1 XP por mensagem, no máximo uma vez a cada 30 segundos (flood não sobe ninguém). O nível 1 pede 100 XP e cada nível seguinte pede 50% a mais. O bot avisa no grupo quando alguém sobe de nível.

- `/level`: seu nível e quanto falta para o próximo.
- `/rank`: os 10 membros com mais XP, pelo nome (sem mostrar o número de ninguém).

Os dados ficam em `database/leveling.json`. Baseado na contribuição de [JohnEdwardMS](https://github.com/JohnEdwardMS).

### Revelar mensagens

Admins podem responder a um texto, imagem, vídeo ou áudio com `/revelar` (aliases: `/rv` e `/reveal`) para reenviar o conteúdo, inclusive mensagens de visualização única que o bot recebeu. Para recuperar um texto omitido na resposta, o bot precisa ter recebido o original nos últimos 30 minutos e não pode ter reiniciado nesse intervalo. A recuperação é limitada ao mesmo chat; se o conteúdo não estiver disponível, o comando avisa.

### Horóscopo

Use `/horoscopo câncer` ou `/signo câncer` com o prefixo do seu grupo. O bot envia a imagem do signo com a previsão semanal na legenda. Cada consulta bem-sucedida custa 1 crédito da Spider X API.

### Vozes especiais

Os comandos geram uma mensagem de voz com IA via Spider X API e aceitam até 512 caracteres.
A API retorna JSON com `success` e `url`; o bot baixa o MP3 pela URL temporária, com nome aleatório e remoção programada após 5 minutos.
Use o prefixo configurado no seu grupo.

| Exemplo | Aliases |
| --- | --- |
| `/vozbobesponja Olá, tudo bem?` | `/bobesponjavoz`, `/voicebobesponja`, `/bobesponjavoice` |
| `/vozbolsonaro Bom dia, pessoal!` | `/bolsonarovoz`, `/voicebolsonaro`, `/bolsonarovoice` |
| `/vozcapitao Pede pra sair!` | `/capitaovoz`, `/voicecapitao`, `/capitaovoice`, `/vozcapitaonascimento` |
| `/vozcreuza Olá, tudo bem?` | `/creuzavoz`, `/voicecreuza`, `/creuzavoice` |
| `/vozgoku Oi, eu sou o Goku!` | `/gokuvoz`, `/voicegoku`, `/gokuvoice` |
| `/vozisabela Olá, tudo bem?` | `/isabelavoz`, `/voiceisabela`, `/isabelavoice` |
| `/vozlula Olá, tudo bem?` | `/lulavoz`, `/voicelula`, `/lulavoice` |
| `/voznaruto Oi, eu sou o Naruto!` | `/narutovoz`, `/voicenaruto`, `/narutovoice` |
| `/vozneymar Bom dia, pessoal!` | `/neymarvoz`, `/voiceneymar`, `/neymarvoice` |
| `/vozpicapau Olá, tudo bem?` | `/picapauvoz`, `/voicepicapau`, `/picapauvoice` |
| `/vozsasuke Oi, eu sou o Sasuke!` | `/sasukevoz`, `/voicesasuke`, `/sasukevoice` |
| `/vozsilviosantos Olá, tudo bem?` | `/silviosantosvoz`, `/voicesilviosantos`, `/silviosantosvoice` |

### IAs de imagem

| Exemplo | Modelo | Aliases |
| --- | --- | --- |
| `/recraft Um cachorro azul` | Recraft V4.1 Flash | `/recraftv41flash` |
| `/recraftv2 Um cachorro azul` | Recraft V4.1 Flash V2 | `/recraftv41flashv2` |
| `/hyimage Um cachorro azul` | Tencent Hy Image 3.5 (gera imagens em 1K) | `/hyimage35`, `/tencent` |

### IAs de texto com imagem opcional

`/claude`, `/gemini`, `/gpt56luna`, `/gpt6luna`, `/qwen37`, `/qwen38`, `/deepseek41` e `/glm` aceitam uma pergunta em texto e, opcionalmente, uma imagem (envie a imagem com o comando na legenda). A imagem deve ser JPEG, PNG ou WebP de até 5 MB.

| Exemplo | Modelo | Aliases |
| --- | --- | --- |
| `/deepseek41 Explique o que é uma API REST` | DeepSeek V4.1 Flash | `/deepseekv41flash` |
| `/glm Revise este código` | GLM 5.3 Flash (foco em programação e análise) | `/glm53`, `/glm53flash` |

## Auto responder

O Takeshi Bot possui um auto-responder embutido, edite o arquivo em `./database/auto-responder.json`:

```json
[
    {
        "match": "Oi",
        "answer": "Olá, tudo bem?"
    },
    {
        "match": "Tudo bem",
        "answer": "Estou bem, obrigado por perguntar"
    },
    {
        "match": "Qual seu nome",
        "answer": "Meu nome é Takeshi Bot"
    }
]
```

## Onde fica o menu do bot?

O menu do bot fica dentro da pasta `src` no arquivo chamado `menu.js`

## Onde modifico a mensagem de boas vindas e quando alguém sai do grupo?

Pelo WhatsApp, com comandos de **admin** no grupo (não edite mais arquivo de código para isso):

1. Ative o recurso no grupo:
   - `=welcome 1` liga as boas-vindas
   - `=exit 1` liga a mensagem de saída
2. Defina o texto:
   - `=legendabv Seja bem vindo(a), @member!`
   - `=legendasaiu Poxa, @member saiu do grupo...`

Use `@member` na mensagem para mencionar quem entrou ou saiu.

Sem argumentos (`=legendabv` ou `=legendasaiu`), o bot mostra a mensagem atual.

As mensagens ficam salvas em `database/config.json` (`welcome_message` e `exit_message`). O padrão de fábrica já vem preenchido com texto genérico.

## Diagrama de como os comandos funcionam

```mermaid
%%{init: {
  "theme": "dark",
  "themeVariables": {
    "background": "#0d1117",
    "mainBkg": "#161b22",
    "primaryColor": "#1f6feb",
    "primaryTextColor": "#ffffff",
    "primaryBorderColor": "#8b949e",
    "secondaryColor": "#238636",
    "tertiaryColor": "#9e6a03",
    "lineColor": "#8b949e",
    "textColor": "#ffffff",
    "actorBkg": "#21262d",
    "actorBorder": "#8b949e",
    "actorTextColor": "#ffffff",
    "actorLineColor": "#8b949e",
    "signalColor": "#e6edf3",
    "signalTextColor": "#ffffff",
    "labelBoxBkgColor": "#21262d",
    "labelBoxBorderColor": "#8b949e",
    "labelTextColor": "#ffffff",
    "loopTextColor": "#ffffff",
    "noteBkgColor": "#21262d",
    "noteTextColor": "#ffffff",
    "noteBorderColor": "#8b949e",
    "activationBkgColor": "#1f6feb",
    "activationBorderColor": "#58a6ff",
    "sequenceNumberColor": "#ffffff"
  }
}}%%
sequenceDiagram
    autonumber
    participant User as 👤 Usuário
    participant Bot as 🤖 Takeshi Bot
    participant Cmd as 📂 Arquivo do Comando

    Note over User,Cmd: 🚀 QUANDO VOCÊ MANDA UM COMANDO

    %% ========== USUÁRIO ENVIA ==========
    rect rgba(56, 139, 253, 0.12)
        Note over User,Bot: 1️⃣ Usuário envia comando
        User->>Bot: /menu
        Note over Bot: Bot recebe a mensagem
    end

    %% ========== BOT PROCESSA ==========
    rect rgba(63, 185, 80, 0.12)
        Note over Bot: 2️⃣ Bot verifica e procura o comando

        Bot->>Bot: Verifica se o grupo está ativo
        Bot->>Bot: Verifica se o prefixo está correto
        Bot->>Bot: Procura o comando menu

        Note over Bot: Busca em:<br/>📁 src/commands/owner/<br/>📁 src/commands/admin/<br/>📁 src/commands/member/

        Bot->>Bot: ✅ Encontrou: member/menu.js
        Bot->>Bot: Verifica se você tem permissão

        Note over Bot: Permissão baseada na pasta:<br/>owner = só dono do bot<br/>admin = admins do grupo<br/>member = qualquer um
    end

    %% ========== COMANDO EXECUTA ==========
    rect rgba(163, 113, 247, 0.12)
        Note over Bot,Cmd: 3️⃣ Executa o arquivo do comando

        Bot->>Cmd: Chama menu.js

        Note over Cmd: O arquivo menu.js recebe tudo pronto:<br/>sendReply, sendImage, args<br/>e mais 50+ funções prontas

        Cmd->>Cmd: Lógica do comando menu
        Note over Cmd: Carrega imagem do menu<br/>Monta o texto com comandos<br/>Envia imagem + texto

        Cmd->>Bot: sendImageFromFile(imagem, texto)
    end

    %% ========== RESPOSTA ==========
    rect rgba(63, 185, 80, 0.12)
        Note over Bot,User: 4️⃣ Bot responde
        Bot->>User: 📱 Envia o menu
        Note over User: ✅ Você recebe a resposta
    end

    %% ========== RESUMO ==========
    rect rgba(210, 153, 34, 0.12)
        Note over User,Cmd: 📝 RESUMO SIMPLES
        Note over User,Cmd: 1️⃣ Você envia: /menu<br/>2️⃣ Bot procura menu.js nas pastas de comando<br/>3️⃣ Bot verifica permissão<br/>4️⃣ Arquivo menu.js executa com funções prontas<br/>5️⃣ Você recebe a resposta<br/><br/>💡 DICA: cada comando é um arquivo separado<br/>Não existe switch/case gigante
    end
```

## Diagrama de como funcionam os middlewares (interceptadores) de recepção e saída

```mermaid
%%{init: {
  "theme": "dark",
  "themeVariables": {
    "background": "#0d1117",
    "mainBkg": "#161b22",
    "primaryColor": "#1f6feb",
    "primaryTextColor": "#ffffff",
    "primaryBorderColor": "#8b949e",
    "secondaryColor": "#238636",
    "tertiaryColor": "#9e6a03",
    "lineColor": "#8b949e",
    "textColor": "#ffffff",
    "actorBkg": "#21262d",
    "actorBorder": "#8b949e",
    "actorTextColor": "#ffffff",
    "actorLineColor": "#8b949e",
    "signalColor": "#e6edf3",
    "signalTextColor": "#ffffff",
    "labelBoxBkgColor": "#21262d",
    "labelBoxBorderColor": "#8b949e",
    "labelTextColor": "#ffffff",
    "loopTextColor": "#ffffff",
    "noteBkgColor": "#21262d",
    "noteTextColor": "#ffffff",
    "noteBorderColor": "#8b949e",
    "activationBkgColor": "#1f6feb",
    "activationBorderColor": "#58a6ff",
    "sequenceNumberColor": "#ffffff"
  }
}}%%
sequenceDiagram
    autonumber
    participant Admin as 👮 Admin
    participant Bot as 🤖 Takeshi Bot
    participant User as 👤 Novo Membro

    Note over Admin,User: 🚀 QUANDO ALGUÉM ENTRA OU SAI DO GRUPO

    %% ========== ALGUÉM ENTRA ==========
    rect rgba(56, 139, 253, 0.12)
        Note over Admin,User: ✅ Alguém entra no grupo

        Admin->>Bot: Adiciona João ao grupo
        Bot->>Bot: Detecta que alguém entrou

        Bot->>Bot: Boas-vindas ativada? (comando /welcome on)

        alt Boas-vindas ativada
            Bot->>Bot: Pega mensagem de boas-vindas
            Note over Bot: Substitui placeholders:<br/>nome → João<br/>grupo → Nome do grupo
            Bot->>User: 👋 Bem-vindo João ao grupo XYZ
            Note over User: ✅ Novo membro recebe mensagem
        else Boas-vindas desativada
            Note over Bot: ℹ️ Não faz nada
        end
    end

    %% ========== ALGUÉM SAI ==========
    rect rgba(63, 185, 80, 0.12)
        Note over Admin,User: ❌ Alguém sai do grupo

        Admin->>Bot: Remove Maria do grupo
        Bot->>Bot: Detecta que alguém saiu

        Bot->>Bot: Mensagem de saída ativada? (comando /exit on)

        alt Mensagem de saída ativada
            Bot->>Bot: Pega mensagem de despedida
            Note over Bot: Substitui placeholders:<br/>nome → Maria<br/>grupo → Nome do grupo
            Bot->>Admin: 👋 Maria saiu do grupo XYZ
            Note over Admin: ✅ Grupo recebe notificação
        else Mensagem de saída desativada
            Note over Bot: ℹ️ Não faz nada
        end

        Bot->>Bot: Limpa dados de Maria<br/>(mute e afins, se existirem)
    end

    %% ========== RESUMO ==========
    rect rgba(210, 153, 34, 0.12)
        Note over Admin,User: 📝 RESUMO SIMPLES
        Note over Admin,User: 1️⃣ Alguém entra ou sai do grupo<br/>2️⃣ Bot detecta automaticamente<br/>3️⃣ Se configurado, envia mensagem personalizada<br/>4️⃣ Limpa dados de quem saiu<br/><br/>💡 ATIVAR: /welcome on ou /exit on<br/>💡 DESATIVAR: /welcome off ou /exit off
    end
```

## Custom Middleware - Personalize o bot sem modificar arquivos principais

O arquivo `src/middlewares/customMiddleware.js` permite adicionar lógica personalizada sem mexer nos arquivos core do bot.

### Quando usar?

- ✅ Adicionar comportamentos personalizados
- ✅ Criar logs customizados
- ✅ Implementar lógica específica por grupo
- ✅ Reagir a eventos automáticos

### Exemplos práticos

#### Exemplo 1: Reagir automaticamente a mensagens

```javascript
export async function customMiddleware({ socket, webMessage, type, commonFunctions }) {
  if (type === "message" && commonFunctions) {
    const { userMessageText } = commonFunctions;
    if (userMessageText?.toLowerCase() === "oi") {
      await socket.sendMessage(webMessage.key.remoteJid, {
        react: { text: "👋", key: webMessage.key }
      });
    }
  }
}
```

#### Exemplo 2: Log quando alguém entra no grupo

```javascript
export async function customMiddleware({ webMessage, type, action }) {
  if (type === "participant" && action === "add") {
    console.log("Novo membro:", webMessage.messageStubParameters[0]);
  }
}
```

#### Exemplo 3: Mensagem personalizada em grupo específico

```javascript
export async function customMiddleware({ type, action, commonFunctions }) {
  const grupoVIP = "120363123456789012@g.us";
  
  if (type === "participant" && action === "add" && commonFunctions?.remoteJid === grupoVIP) {
    const { sendReply } = commonFunctions;
    await sendReply("🎉 Bem-vindo ao grupo VIP!");
  }
}
```

#### Exemplo 4: Usar funções avançadas do bot

```javascript
export async function customMiddleware({ type, commonFunctions }) {
  if (type === "message" && commonFunctions) {
    const {
      sendReply,
      sendSuccessReply,
      args,
      userMessageText,
      isImage,
      downloadImage,
    } = commonFunctions;
    
    // Sua lógica personalizada aqui
  }
}
```

### Parâmetros disponíveis

| Parâmetro | Tipo | Descrição |
|-----------|------|----------|
| `socket` | Object | Socket de compatibilidade (services/wa.js) para enviar mensagens |
| `webMessage` | Object | Mensagem completa do WhatsApp |
| `type` | String | "message" ou "participant" |
| `commonFunctions` | Object/null | Todas as funções do bot (null para eventos de participantes) |
| `action` | String | "add" ou "remove" (apenas em eventos de participantes) |
| `data` | String | Dados do participante (apenas em eventos de participantes) |

## Estrutura de pastas

- 📁 .github ➔ _workflows de CI/CD e arquivo para o agente do copilot_
- 📁 assets ➔ _arquivos de mídia_
  - 📁 auth ➔ _arquivos da conexão do bot_
  - 📁 images ➔ _arquivos de imagem_
    - 📁 funny ➔ _gifs de comandos de diversão_
  - 📁 samples ➔ _arquivos de exemplo para testes_
  - 📁 temp ➔ _arquivos temporários_
- 📁 database ➔ _arquivos de dados_
- 📁 diagrams ➔ _diagramas de fluxos de dados e execução do Bot_
- 📁 node_modules ➔ _módulos do Node.js_
- 📁 scripts ➔ _scripts de apoio_
- 📁 src ➔ _código fonte do bot (geralmente você mexerá mais aqui)_
  - 📁 @types ➔ _pasta onde fica as definições de tipos_
  - 📁 commands ➔ _pasta onde ficam os comandos_
    - 📁 admin ➔ _pasta onde ficam os comandos administrativos_
    - 📁 member ➔ _pasta onde ficam os comandos gerais (todos poderão utilizar)_
      - 📁 exemplos ➔ _pasta de exemplos apenas para exploração e reaproveitamento em comandos próprios_
    - 📁 owner ➔ _pasta onde ficam os comandos de dono (grupo e bot)_
    - 📝🤖-como-criar-comandos.js ➔ _arquivo de exemplo de como criar um comando_
  - 📁 errors ➔ _classes de erros usadas nos comandos_
  - 📁 middlewares ➔ _interceptadores de requisições_
  - 📁 services ➔ _serviços diversos_
  - 📁 test ➔ _testes_
  - 📁 utils ➔ _utilitários_
  - 📝 config.js ➔ _arquivo de configurações do bot_
  - 📝 connection.js ➔ _script de conexão do bot com a Baileys_
  - 📝 index.js ➔ _script ponto de entrada do bot_
  - 📝 loader.js ➔ _script de carga de funções_
  - 📝 menu.js ➔ _menu do bot_
  - 📝 messages.js ➔ _mensagens utilitárias (ex.: limpar chat); boas-vindas/saída ficam em database/config.json via legendabv e legendasaiu_
  - 📝 test.js ➔ _script de testes_
- 📝 .gitignore ➔ _arquivo para não subir certas pastas no GitHub_
- 📝 ⚡-cases-estao-aqui.js ➔ _easter egg_
- 📝 AGENTS.md ➔ _arquivo de instruções para IA's_
- 📝 CLAUDE.md ➔ _arquivo de instruções para a IA Claude_
- 📝 GEMINI.md ➔ _arquivo de instruções para a IA Gemini_
- 📝 CONTRIBUTING.md ➔ _guia de contribuição_
- 📝 LICENSE ➔ _arquivo de licença_
- 📝 package-lock.json ➔ _arquivo de cache das dependências do bot_
- 📝 package.json ➔ _arquivo de definição das dependências do bot_
- 📝 README.md ➔ _esta documentação_
- 📝 reset-qr-auth.sh ➔ _arquivo para excluir as credenciais do bot_
- 📝 update.sh ➔ _arquivo de atualização do bot_

## Atualizar o bot

Execute `bash update.sh`

O script mescla a versão oficial com as suas alterações: comandos que você criou ou editou continuam no lugar. Se o mesmo trecho de um arquivo foi mudado por você e pelo bot oficial, ele pergunta o que fazer; ao aceitar a versão oficial, suas alterações ficam guardadas em um branch `backup-antes-da-atualizacao-...`. Quando as dependências mudam (como nesta versão, que sobe a Baileys para a 7.4.0), ele já roda o `npm install`.

## Testes

Execute `npm run test:all`

## Erros comuns

### 📁 Operação negada ao extrair a pasta

O erro abaixo acontece quando é feito o download do arquivo ZIP direto no celular em algumas versões do apk ZArchiver e também de celulares sem root.

Para resolver, siga o [tutorial de instalação via git clone](#instalação-no-termux).

![erro comum 1](./assets/images/erro-comum-1.jpg)

### 🔄 Remoção dos arquivos de sessão e conectar novamente

Caso dê algum erro na conexão, digite o seguinte comando:

```sh
bash reset-qr-auth.sh
```

Depois, remova o dispositivo do WhatsApp indo nas configurações do WhatsApp em "dispositivos conectados" e repita
o procedimento de iniciar o bot com `npm start`.

### ⏱️ Erro `rate-overlimit` após muito tempo offline

Quando o bot fica muito tempo desligado (por exemplo, horas ou um dia inteiro), ao religar ele pode tentar processar muitas mensagens acumuladas de uma vez.
Isso pode disparar erro de `rate-overlimit` durante a sincronização.

![erro comum 3](./assets/images/erro-comum-3.png)

Para corrigir, reinicie a autenticação do WhatsApp:

```sh
bash reset-qr-auth.sh
```

Em seguida, conecte o número novamente no WhatsApp em "dispositivos conectados".

### 🔐 Permission denied (permissão negada) ao acessar `cd /sdcard`

![erro comum 2](./assets/images/erro-comum-2.png)

Abra o termux, digite `termux-setup-storage` e depois, aceite as permissões

### ⚙️ Você configura o token da Spider API, prefixo, etc e o bot não reconhece

Verifique se você não tem dois Takeshi's rodando no seu celular, muitas pessoas baixam o zip e seguem o tutorial, porém, **o tutorial não explica pelo zip, e sim, pelo git clone**.

Geralmente as pessoas que cometem esse erro, ficam com dois bots:

1. O primeiro dentro da `/sdcard`
2. O segundo na pasta `/storage/emulated/0/Download`, que no zip fica como `takeshi-bot-main`

Você deve apagar um dos bots e tanto configurar quanto executar **apenas um**

## Inscreva-se no canal

[![YouTube](https://img.shields.io/badge/YouTube-FF0000?style=for-the-badge&logo=youtube&logoColor=white)](https://www.youtube.com/@devgui_?sub_confirmation=1)

## Contribuindo com o projeto

Contribuições estão abertas de novo: Issues e Pull Requests são bem-vindos.

O modelo é simples (título, tipo, descrição e se testou). Detalhes em [CONTRIBUTING.md](./CONTRIBUTING.md).

## Licença

[GPL-3.0](https://github.com/guiireal/takeshi-bot/blob/main/LICENSE)

Este projeto está licenciado sob a Licença Pública Geral GNU (GPL-3.0).
Isso significa que:

- Você pode usar este código como quiser, seja para projetos pessoais ou comerciais.
- Você pode modificar o código para adaptá-lo às suas necessidades.
- Você pode compartilhar ou vender o código, mesmo modificado, mas precisa:
  - Manter os créditos ao autor original (Guilherme França - Dev Gui).
  - Tornar o código modificado disponível sob a mesma licença GPL-3.0.

O que você não pode fazer:

- Não pode transformar este código em algo proprietário (fechado) e impedir outras pessoas de acessá-lo ou usá-lo.

Esta licença garante que todos tenham acesso ao código-fonte e podem colaborar livremente, promovendo o compartilhamento e o aprimoramento do projeto.
