/**
 * Where custom domains must point, and (optionally) attaching them to the Vercel project so it serves
 * them with SSL. Without VERCEL_TOKEN + VERCEL_PROJECT_ID the platform admin adds domains in Vercel by hand;
 * verification then relies on DNS checks only.
 */
export type HostingEnv = Record<string, string | undefined>;

export const targets = (env: HostingEnv = process.env) => ({
  a: env.DOMAIN_A_RECORD ?? "76.76.21.21",
  cname: (env.DOMAIN_CNAME_TARGET ?? "cname.vercel-dns.com").toLowerCase(),
});

export interface DomainHost {
  readonly automatic: boolean;
  attach(hostname: string): Promise<void>;
  detach(hostname: string): Promise<void>;
  /** true when the host reports the domain as correctly configured and verified. */
  ready(hostname: string): Promise<boolean | null>;
}

class ManualHost implements DomainHost {
  readonly automatic = false;
  async attach() {}
  async detach() {}
  async ready() {
    return null; // unknown: rely on DNS checks
  }
}

export class VercelHost implements DomainHost {
  readonly automatic = true;
  constructor(
    private token: string,
    private projectId: string,
    private teamId?: string,
    private f: typeof fetch = fetch,
  ) {}
  private url(path: string) {
    const u = new URL(`https://api.vercel.com${path}`);
    if (this.teamId) u.searchParams.set("teamId", this.teamId);
    return u.toString();
  }
  private async call(path: string, init: RequestInit = {}) {
    return this.f(this.url(path), {
      ...init,
      headers: {
        authorization: `Bearer ${this.token}`,
        "content-type": "application/json",
      },
    });
  }
  async attach(hostname: string) {
    const r = await this.call(`/v10/projects/${this.projectId}/domains`, {
      method: "POST",
      body: JSON.stringify({ name: hostname }),
    });
    // 409: already on this project — fine
    if (!r.ok && r.status !== 409)
      throw new Error(
        `Vercel attach HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`,
      );
  }
  async detach(hostname: string) {
    const r = await this.call(
      `/v9/projects/${this.projectId}/domains/${encodeURIComponent(hostname)}`,
      { method: "DELETE" },
    );
    if (!r.ok && r.status !== 404)
      throw new Error(`Vercel detach HTTP ${r.status}`);
  }
  async ready(hostname: string) {
    const h = encodeURIComponent(hostname);
    const [d, c] = await Promise.all([
      this.call(`/v9/projects/${this.projectId}/domains/${h}`),
      this.call(`/v6/domains/${h}/config`),
    ]);
    if (!d.ok || !c.ok) return false;
    const domain = (await d.json()) as { verified?: boolean };
    const config = (await c.json()) as { misconfigured?: boolean };
    return domain.verified === true && config.misconfigured === false;
  }
}

export function getDomainHost(env: HostingEnv = process.env): DomainHost {
  return env.VERCEL_TOKEN && env.VERCEL_PROJECT_ID
    ? new VercelHost(
        env.VERCEL_TOKEN,
        env.VERCEL_PROJECT_ID,
        env.VERCEL_TEAM_ID,
      )
    : new ManualHost();
}
