import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import https from "node:https";
import net from "node:net";
import type { LookupFunction } from "node:net";
import { MAX_IMAGE_BYTES, sniffImage } from "./images";

/**
 * Fetching an image from a URL supplied by an AI model or a user (SSRF-sensitive).
 * - https only, default port, no credentials in the URL.
 * - Every address the connection will use is checked: the check runs inside the socket's own DNS lookup,
 *   so a hostname cannot resolve to a public IP for the check and a private one for the connection (rebinding).
 * - IP literals are checked directly (Node skips lookup for them).
 * - At most 3 redirects, each re-validated; 10s timeout; 5MB cap; the bytes must really be an image.
 */
export class RemoteFetchError extends Error {
  constructor(
    public code:
      | "invalid_url"
      | "blocked_address"
      | "too_large"
      | "not_image"
      | "http_error"
      | "timeout"
      | "too_many_redirects"
      | "network",
    message: string,
  ) {
    super(message);
  }
}

const v4ToInt = (ip: string) =>
  ip.split(".").reduce((n, o) => (n << 8) + Number(o), 0) >>> 0;
const inV4 = (ip: string, base: string, bits: number) => {
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (v4ToInt(ip) & mask) === (v4ToInt(base) & mask);
};
const BLOCKED_V4: [string, number][] = [
  ["0.0.0.0", 8], // "this" network
  ["10.0.0.0", 8],
  ["100.64.0.0", 10], // carrier-grade NAT
  ["127.0.0.0", 8],
  ["169.254.0.0", 16], // link-local, cloud metadata
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4], // multicast
  ["240.0.0.0", 4], // reserved + broadcast
];

/** True for any address that is not a normal public unicast address. */
export function isBlockedAddress(ip: string): boolean {
  const kind = net.isIP(ip);
  if (kind === 4) return BLOCKED_V4.some(([b, bits]) => inV4(ip, b, bits));
  if (kind !== 6) return true;
  const a = ip.toLowerCase().split("%")[0];
  // IPv4-mapped / -compatible (::ffff:1.2.3.4, ::1.2.3.4)
  const mapped = a.match(/^::(?:ffff:)?(\d+\.\d+\.\d+\.\d+)$/);
  if (mapped) return isBlockedAddress(mapped[1]);
  if (/^::ffff:[0-9a-f]{1,4}:[0-9a-f]{1,4}$/.test(a)) return true; // mapped, hex form
  if (a === "::" || a === "::1") return true;
  const first = parseInt(a.split(":")[0] || "0", 16);
  if ((first & 0xfe00) === 0xfc00) return true; // fc00::/7 unique local
  if ((first & 0xffc0) === 0xfe80) return true; // fe80::/10 link-local
  if ((first & 0xff00) === 0xff00) return true; // multicast
  if (first === 0x2001 && a.startsWith("2001:db8")) return true; // documentation
  if (first === 0x64 && a.startsWith("64:ff9b")) return true; // NAT64 → could reach v4 private
  if (first === 0x2002) return true; // 6to4 embeds arbitrary v4
  return false;
}

type Resolver = (
  host: string,
  cb: (err: NodeJS.ErrnoException | null, addrs: LookupAddress[]) => void,
) => void;
const systemResolver: Resolver = (host, cb) =>
  dnsLookup(host, { all: true }, cb);

/** A socket lookup that refuses to connect anywhere private. Exported for tests. */
export function guardedLookup(
  resolve: Resolver = systemResolver,
): LookupFunction {
  return (hostname, options, callback) => {
    resolve(hostname, (err, addrs) => {
      if (err) return callback(err, "", 4);
      const bad =
        !addrs.length || addrs.some((x) => isBlockedAddress(x.address));
      if (bad) {
        const e = new RemoteFetchError(
          "blocked_address",
          "הכתובת מפנה לרשת פנימית ונחסמה",
        ) as unknown as NodeJS.ErrnoException;
        return callback(e, "", 4);
      }
      if ((options as { all?: boolean }).all)
        return (callback as unknown as (e: null, a: LookupAddress[]) => void)(
          null,
          addrs,
        );
      callback(null, addrs[0].address, addrs[0].family);
    });
  };
}

/** Validates the URL shape; returns the parsed URL. */
export function checkRemoteUrl(raw: string): URL {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    throw new RemoteFetchError("invalid_url", "כתובת לא תקינה");
  }
  if (u.protocol !== "https:")
    throw new RemoteFetchError("invalid_url", "רק כתובות https מותרות");
  if (u.username || u.password)
    throw new RemoteFetchError("invalid_url", "כתובת עם פרטי התחברות אסורה");
  if (u.port && u.port !== "443")
    throw new RemoteFetchError("invalid_url", "רק פורט ברירת המחדל מותר");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host) && isBlockedAddress(host))
    throw new RemoteFetchError(
      "blocked_address",
      "הכתובת מפנה לרשת פנימית ונחסמה",
    );
  if (
    !net.isIP(host) &&
    (host === "localhost" || host.endsWith(".localhost") || !host.includes("."))
  )
    throw new RemoteFetchError(
      "blocked_address",
      "הכתובת מפנה לרשת פנימית ונחסמה",
    );
  return u;
}

type Opts = {
  resolver?: Resolver;
  timeoutMs?: number;
  maxBytes?: number;
  accept?: string;
};

function getOnce(
  u: URL,
  o: Required<Opts>,
): Promise<{ redirect?: string; bytes?: Uint8Array }> {
  return new Promise((resolve, reject) => {
    const req = https.get(
      u,
      {
        lookup: guardedLookup(o.resolver),
        timeout: o.timeoutMs,
        headers: { accept: o.accept, "user-agent": "ecomm-il-import/1" },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        if (status >= 300 && status < 400 && res.headers.location) {
          res.resume();
          return resolve({ redirect: new URL(res.headers.location, u).href });
        }
        if (status !== 200) {
          res.resume();
          return reject(
            new RemoteFetchError("http_error", `השרת החזיר שגיאה ${status}`),
          );
        }
        const declared = Number(res.headers["content-length"] ?? 0);
        if (declared > o.maxBytes) {
          res.destroy();
          return reject(
            new RemoteFetchError(
              "too_large",
              `הקובץ גדול מ-${Math.round(o.maxBytes / 1_000_000)}MB`,
            ),
          );
        }
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > o.maxBytes) {
            res.destroy();
            reject(
              new RemoteFetchError(
                "too_large",
                `הקובץ גדול מ-${Math.round(o.maxBytes / 1_000_000)}MB`,
              ),
            );
          } else chunks.push(c);
        });
        res.on("end", () =>
          resolve({ bytes: new Uint8Array(Buffer.concat(chunks)) }),
        );
        res.on("error", (e) => reject(e));
      },
    );
    req.on("timeout", () => {
      req.destroy(new RemoteFetchError("timeout", "ההורדה ארכה יותר מדי"));
    });
    req.on("error", (e) =>
      reject(
        e instanceof RemoteFetchError
          ? e
          : new RemoteFetchError("network", "לא ניתן להוריד את הקובץ"),
      ),
    );
  });
}

/** Downloads an image from a public https URL, safely. Returns the bytes and their real type. */
export async function fetchRemoteImage(raw: string, opts: Opts = {}) {
  const o: Required<Opts> = {
    resolver: opts.resolver ?? systemResolver,
    timeoutMs: opts.timeoutMs ?? 10_000,
    maxBytes: opts.maxBytes ?? MAX_IMAGE_BYTES,
    accept: "image/*",
  };
  let url = checkRemoteUrl(raw);
  for (let hop = 0; hop <= 3; hop++) {
    const r = await getOnce(url, o);
    if (r.bytes) {
      const kind = sniffImage(r.bytes);
      if (!kind)
        throw new RemoteFetchError(
          "not_image",
          "הקובץ בכתובת אינו תמונה נתמכת",
        );
      return { bytes: r.bytes, kind };
    }
    url = checkRemoteUrl(r.redirect!);
  }
  throw new RemoteFetchError("too_many_redirects", "יותר מדי הפניות");
}

/** Same safety rules, for a data file (supplier price list). No type check: the caller parses it. */
export async function fetchRemoteFile(raw: string, opts: Opts = {}) {
  const o: Required<Opts> = {
    resolver: opts.resolver ?? systemResolver,
    timeoutMs: opts.timeoutMs ?? 30_000,
    maxBytes: opts.maxBytes ?? 20_000_000,
    accept:
      opts.accept ??
      "text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,*/*;q=0.5",
  };
  let url = checkRemoteUrl(raw);
  for (let hop = 0; hop <= 3; hop++) {
    const r = await getOnce(url, o);
    if (r.bytes) return { bytes: r.bytes, url: url.href };
    url = checkRemoteUrl(r.redirect!);
  }
  throw new RemoteFetchError("too_many_redirects", "יותר מדי הפניות");
}
