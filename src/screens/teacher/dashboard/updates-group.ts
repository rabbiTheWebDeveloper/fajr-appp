import { IT_UPDATES_WHATSAPP_GROUP_URL } from "@/config/community-links";
import { openExternal } from "@/lib/device";

/** Opens the invitation to the IT & System Updates group: in WhatsApp when it is on the phone, otherwise in the browser */
export const openUpdatesGroup = () => void openExternal(IT_UPDATES_WHATSAPP_GROUP_URL);
