import { describe, expect, it } from "vitest";
import {
  offlinePaymentSchema,
  readOfflinePayment,
  unpaidMethodLabel,
} from "@/lib/payments/offline";
import { merchantNewOrderEmail, orderPlacedEmail } from "@/lib/email/templates";
import { orderNotice } from "@/lib/assistant/service";

describe("offline payment settings", () => {
  it("transfer or Bit need instructions; cash alone doesn't", () => {
    expect(
      offlinePaymentSchema.safeParse({ methods: ["bit"], instructions: "" })
        .success,
    ).toBe(false);
    expect(
      offlinePaymentSchema.safeParse({ methods: ["cash"], instructions: "" })
        .success,
    ).toBe(true);
  });
  it("bad JSON in settings reads as off; methods are de-duplicated in a fixed order", () => {
    expect(readOfflinePayment({ offlinePayment: { methods: ["x"] } })).toEqual({
      methods: [],
      instructions: "",
    });
    expect(
      readOfflinePayment({
        offlinePayment: {
          methods: ["bit", "cash", "bit"],
          instructions: "ביט ל-050",
        },
      }).methods,
    ).toEqual(["cash", "bit"]);
  });
  it("only an unpaid offline order gets a label", () => {
    expect(
      unpaidMethodLabel({ status: "pending_payment", paymentMethod: "bit" }),
    ).toBe("ביט / פייבוקס");
    expect(
      unpaidMethodLabel({ status: "paid", paymentMethod: "bit" }),
    ).toBeUndefined();
    expect(
      unpaidMethodLabel({ status: "pending_payment", paymentMethod: "card" }),
    ).toBeUndefined();
  });
  it("messages say 'not paid yet' instead of 'paid'", () => {
    const o = {
      storeName: "מאפה",
      number: 7,
      totalAgorot: 8000,
      customerName: "דנה",
      items: [{ title: "משלוח מנות", qty: 1, unitPriceAgorot: 8000 }],
    };
    const m = merchantNewOrderEmail("a@b.test", {
      ...o,
      channel: "web",
      fulfillment: "pickup",
      link: "https://x.test",
      unpaidMethod: "העברה בנקאית",
    });
    expect(m.text).toContain("טרם שולמה");
    expect(m.text).not.toContain("שולמה ב-");
    const c = orderPlacedEmail("c@d.test", o, {
      methodLabel: "ביט / פייבוקס",
      instructions: "ביט ל-050-0000000",
    });
    expect(c.text).toContain("ביט ל-050-0000000");
    expect(c.html).toContain("ביט ל-050-0000000");
    const t = orderNotice(
      {
        number: 7,
        totalAgorot: 8000,
        channel: "web",
        shippingMethod: "pickup",
        shippingAddress: null,
        notes: "",
        customerName: "דנה",
        items: [{ title: "משלוח מנות", qty: 1 }],
        unpaidMethod: "מזומן באיסוף או במסירה",
      },
      "https://x.test",
    );
    expect(t).toContain("טרם שולמה");
  });
});
