import { PREFIX } from "../../../config.js";

export default {
  name: "raw-message",
  description: "Obtem dados brutos da mensagem",
  commands: ["rawmessage", "raw"],
  usage: `${PREFIX}rawmessage`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ webMessage, sendReply }) => {
    await sendReply(JSON.stringify(webMessage, null, 2));
  },
};
