import http from "node:http";
import { randomUUID } from "node:crypto";
import type { AddressInfo } from "node:net";

/**
 * A stand-in for Cardcom's API v11 (LowProfile + refunds) for tests: same request/response shapes as the
 * adapter uses, a hosted "payment page", and a webhook to the URL the merchant registered. A low-profile
 * page can only be read back with the SAME terminal + API name that created it (like the real thing).
 */
type Lp = {
  id: string;
  terminal: number;
  apiName: string;
  amount: number;
  returnValue: string;
  webhookUrl: string;
  successUrl: string;
  tx?: number;
};

export async function startFakeCardcom(port = 0) {
  const lps = new Map<string, Lp>();
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  let txSeq = 1000;
  const readJson = (req: http.IncomingMessage) =>
    new Promise<Record<string, unknown>>((resolve) => {
      let raw = "";
      req.on("data", (c) => (raw += c));
      req.on("end", () => {
        try {
          resolve(JSON.parse(raw || "{}"));
        } catch {
          resolve({});
        }
      });
    });
  const json = (res: http.ServerResponse, body: unknown) => {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(body));
  };

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const base = `http://localhost:${(server.address() as AddressInfo).port}`;
    if (req.method === "POST" && url.pathname.startsWith("/api/v11/")) {
      const body = await readJson(req);
      const path = url.pathname.slice("/api/v11/".length);
      calls.push({ path, body });
      const owns = (lp?: Lp) =>
        lp &&
        lp.terminal === Number(body.TerminalNumber) &&
        lp.apiName === body.ApiName;
      if (path === "LowProfile/Create") {
        const id = randomUUID();
        lps.set(id, {
          id,
          terminal: Number(body.TerminalNumber),
          apiName: String(body.ApiName),
          amount: Number(body.Amount),
          returnValue: String(body.ReturnValue),
          webhookUrl: String(body.WebHookUrl),
          successUrl: String(body.SuccessRedirectUrl),
        });
        return json(res, {
          ResponseCode: 0,
          LowProfileId: id,
          Url: `${base}/pay/${id}`,
        });
      }
      if (path === "LowProfile/GetLpResult") {
        const lp = lps.get(String(body.LowProfileId));
        if (!owns(lp))
          return json(res, {
            ResponseCode: 5,
            Description: "not found for this terminal",
          });
        return json(res, {
          ResponseCode: lp!.tx ? 0 : 1,
          LowProfileId: lp!.id,
          ReturnValue: lp!.returnValue,
          ...(lp!.tx
            ? { TranzactionId: lp!.tx, TranzactionInfo: { Amount: lp!.amount } }
            : {}),
        });
      }
      if (path === "Transactions/RefundByTransactionId") {
        const lp = [...lps.values()].find(
          (l) => l.tx === Number(body.TransactionId),
        );
        return json(
          res,
          owns(lp)
            ? { ResponseCode: 0 }
            : { ResponseCode: 7, Description: "no such transaction" },
        );
      }
      return json(res, { ResponseCode: 99, Description: "unknown endpoint" });
    }
    const m = url.pathname.match(/^\/pay\/([\w-]+)(\/confirm)?$/);
    const lp = m ? lps.get(m[1]) : undefined;
    if (lp && req.method === "GET" && !m![2]) {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      return res.end(
        `<!doctype html><html lang="he" dir="rtl"><title>Cardcom (fake)</title><main><h1>דף תשלום קארדקום (בדיקה)</h1><p>סכום: ${lp.amount}</p><form method="post" action="/pay/${lp.id}/confirm"><button>תשלום</button></form></main></html>`,
      );
    }
    if (lp && req.method === "POST" && m![2]) {
      lp.tx = txSeq++;
      // Node cannot resolve *.localhost: deliver through localhost with the original host header
      const target = new URL(lp.webhookUrl);
      const local = target.hostname.endsWith(".localhost");
      await fetch(
        local
          ? `http://localhost:${target.port}${target.pathname}`
          : lp.webhookUrl,
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(local ? { "x-forwarded-host": target.host } : {}),
          },
          body: JSON.stringify({ LowProfileId: lp.id }),
        },
      ).catch(() => undefined);
      res.writeHead(302, { location: lp.successUrl });
      return res.end();
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise<void>((r) => server.listen(port, "127.0.0.1", () => r()));
  const actual = (server.address() as AddressInfo).port;
  return {
    url: `http://localhost:${actual}`,
    calls,
    lps,
    close: () => new Promise<void>((r) => server.close(() => r())),
  };
}
