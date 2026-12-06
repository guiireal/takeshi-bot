import { PREFIX } from "../../config.js";
import { adminMenuMessage } from "../../menu.js";

export default {
  name: "menuadmin",
  description: "Menu de comandos de dono e administradores",
  commands: ["menuadmin", "menuadm", "adminmenu"],
  usage: `${PREFIX}menuadmin`,
  /**
   * @param {CommandHandleProps} props
   */
  handle: async ({ remoteJid, sendSuccessReact, sendReply }) => {
    await sendSuccessReact();
    await sendReply(adminMenuMessage(remoteJid));
  },
};
