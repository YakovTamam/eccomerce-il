import { createHmac, randomBytes } from "node:crypto";

/** Builds provider-format webhook requests for local testing (spec §13 phase 6: "local simulator"). */
export function whatsappSimulatedRequest(o: {
  phoneNumberId: string;
  from: string; // digits, e.g. 972501234567
  name: string;
  text: string;
  appSecret: string;
}) {
  const body = JSON.stringify({
    object: "whatsapp_business_account",
    entry: [
      {
        id: "sim-waba",
        changes: [
          {
            field: "messages",
            value: {
              messaging_product: "whatsapp",
              metadata: {
                display_phone_number: "972000000000",
                phone_number_id: o.phoneNumberId,
              },
              contacts: [{ wa_id: o.from, profile: { name: o.name } }],
              messages: [
                {
                  from: o.from,
                  id: `wamid.SIM${randomBytes(10).toString("hex")}`,
                  timestamp: String(Math.floor(Date.now() / 1000)),
                  type: "text",
                  text: { body: o.text },
                },
              ],
            },
          },
        ],
      },
    ],
  });
  const signature = `sha256=${createHmac("sha256", o.appSecret).update(body).digest("hex")}`;
  return {
    body,
    headers: {
      "content-type": "application/json",
      "x-hub-signature-256": signature,
    },
  };
}

let seq = 0;
export function telegramSimulatedRequest(o: {
  chatId: number;
  name: string;
  text?: string;
  sharePhone?: string;
  secret: string;
}) {
  seq = (seq + 1) % 1000;
  const updateId = Number(
    `${Date.now() % 1_000_000_000}${String(seq).padStart(3, "0")}`,
  );
  const from = { id: o.chatId, is_bot: false, first_name: o.name };
  const body = JSON.stringify({
    update_id: updateId,
    message: {
      message_id: updateId % 1_000_000,
      date: Math.floor(Date.now() / 1000),
      chat: { id: o.chatId, type: "private", first_name: o.name },
      from,
      ...(o.sharePhone
        ? {
            contact: {
              phone_number: o.sharePhone,
              first_name: o.name,
              user_id: o.chatId,
            },
          }
        : { text: o.text ?? "" }),
    },
  });
  return {
    body,
    headers: {
      "content-type": "application/json",
      "x-telegram-bot-api-secret-token": o.secret,
    },
  };
}
