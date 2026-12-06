import $protobuf from "protobufjs/minimal.js";
import { proto } from "baileys";

const Writer = $protobuf.Writer;
const Reader = $protobuf.Reader;

const CHAT_THEME_TYPE = 34;
const CHAT_THEME_FIELD = 30;
const STICKER_AUDIO_FIELD = 26;
const AUDIO_STICKER_FIELD = 134;

let installed = false;

/**
 * A Baileys 7.1.0 ainda não declara no proto o tema do chat nem a figurinha
 * com áudio. Sem estes campos, o encode oficial descarta o conteúdo e o
 * WhatsApp não recebe a mensagem. O número dos campos é o do protocolo.
 */
export function installProtoExtensions() {
  if (installed) {
    return;
  }

  installed = true;

  const themeType = proto.Message.ProtocolMessage.Type;

  if (themeType.CHAT_THEME_SETTING == null) {
    themeType.CHAT_THEME_SETTING = CHAT_THEME_TYPE;
    themeType[CHAT_THEME_TYPE] = "CHAT_THEME_SETTING";
  }

  patchEncodeDecode(proto.Message.ProtocolMessage, {
    field: CHAT_THEME_FIELD,
    read: decodeChatThemeSetting,
    present: (message) => message.chatThemeSetting,
    assign: (message, value) => {
      message.chatThemeSetting = value;
    },
    encode: encodeChatThemeSetting,
  });

  patchEncodeDecode(proto.Message.StickerMessage, {
    field: STICKER_AUDIO_FIELD,
    read: (bytes) => proto.Message.AudioMessage.decode(bytes),
    present: (message) => message.audioMessage,
    assign: (message, value) => {
      message.audioMessage = value;
    },
    encode: (audio) => proto.Message.AudioMessage.encode(audio).finish(),
  });

  patchEncodeDecode(proto.Message, {
    field: AUDIO_STICKER_FIELD,
    read: decodeAudioSticker,
    present: (message) => message.audioStickerMessage,
    assign: (message, value) => {
      message.audioStickerMessage = value;
    },
    encode: encodeAudioSticker,
  });
}

function patchEncodeDecode(type, { field, read, present, assign, encode }) {
  const originalEncode = type.encode;
  const originalDecode = type.decode;

  type.encode = function encodeWithExtension(message, writer, depth) {
    const encoded = originalEncode.call(this, message, writer, depth);

    if (message && present(message)) {
      encoded.uint32((field << 3) | 2).bytes(encode(present(message)));
    }

    return encoded;
  };

  type.decode = function decodeWithExtension(reader, length) {
    const source = reader instanceof Reader ? reader : Reader.create(reader);
    const start = source.pos;
    const end = length === undefined ? source.len : source.pos + length;
    const slice = source.buf.subarray(start, end);
    const extra = readLengthDelimitedField(slice, field);
    const message = originalDecode.call(this, reader, length);

    if (extra) {
      assign(message, read(extra));
    }

    return message;
  };
}

function encodeChatThemeSetting(setting) {
  const writer = Writer.create();

  if (setting.settingTimestampMs != null) {
    writer.uint32(8).int64(setting.settingTimestampMs);
  }

  if (setting.colorSchemeId != null) {
    writer.uint32(26).string(setting.colorSchemeId);
  }

  if (setting.defaultWallpaper) {
    const wallpaper = Writer.create();

    if (setting.defaultWallpaper.isDoodleEnabled != null) {
      wallpaper.uint32(8).bool(setting.defaultWallpaper.isDoodleEnabled);
    }

    writer.uint32(82).bytes(wallpaper.finish());
  }

  return writer.finish();
}

function decodeChatThemeSetting(bytes) {
  const reader = Reader.create(bytes);
  const setting = {};

  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;

    if (field === 1 && wire === 0) {
      setting.settingTimestampMs = reader.int64();
    } else if (field === 3 && wire === 2) {
      setting.colorSchemeId = reader.string();
    } else if (field === 10 && wire === 2) {
      const wallpaper = Reader.create(reader.bytes());
      setting.defaultWallpaper = {};

      while (wallpaper.pos < wallpaper.len) {
        const wallpaperTag = wallpaper.uint32();

        if ((wallpaperTag >>> 3) === 1 && (wallpaperTag & 7) === 0) {
          setting.defaultWallpaper.isDoodleEnabled = wallpaper.bool();
        } else {
          wallpaper.skipType(wallpaperTag & 7);
        }
      }
    } else {
      reader.skipType(wire);
    }
  }

  return setting;
}

function encodeAudioSticker(wrapper) {
  const writer = Writer.create();

  if (wrapper.message) {
    writer.uint32(10).bytes(proto.Message.encode(wrapper.message).finish());
  }

  return writer.finish();
}

function decodeAudioSticker(bytes) {
  const message = readLengthDelimitedField(bytes, 1);

  if (!message) {
    return { message: {} };
  }

  return { message: proto.Message.decode(message) };
}

function readLengthDelimitedField(buffer, wanted) {
  const reader = Reader.create(buffer);

  while (reader.pos < reader.len) {
    const tag = reader.uint32();
    const field = tag >>> 3;
    const wire = tag & 7;

    if (wire === 2) {
      const bytes = reader.bytes();

      if (field === wanted) {
        return bytes;
      }
    } else {
      reader.skipType(wire);
    }
  }

  return null;
}
