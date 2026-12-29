import { describe, expect, it } from "vitest";
import {
  platformJsonLd,
  platformOrigin,
  platformRobots,
  platformSitemap,
  rtlLine,
  serializeJsonLd,
  wrapWords,
} from "@/lib/seo/platform";

const prod = {
  NODE_ENV: "production",
  ROOT_DOMAIN: "xn--4dbklvp7aj.xn--4dbrk0ce",
};

describe("platform SEO", () => {
  it("origin is the apex in production, localhost in dev", () => {
    expect(platformOrigin(prod)).toBe("https://xn--4dbklvp7aj.xn--4dbrk0ce");
    expect(platformOrigin({ NODE_ENV: "production" })).toBe(
      "https://xn--4dbklvp7aj.xn--4dbrk0ce",
    );
    expect(platformOrigin({})).toBe("http://localhost:3000");
  });

  it("sitemap lists the three public pages with absolute URLs", () => {
    expect(platformSitemap(prod, []).map((e) => e.url)).toEqual([
      "https://xn--4dbklvp7aj.xn--4dbrk0ce",
      "https://xn--4dbklvp7aj.xn--4dbrk0ce/accessibility",
      "https://xn--4dbklvp7aj.xn--4dbrk0ce/privacy",
    ]);
  });

  it("sitemap adds the guides only once one is published", () => {
    const urls = platformSitemap(prod, [
      { slug: "a-guide", updated: "2027-01-01" },
    ]).map((e) => e.url);
    expect(urls.slice(3)).toEqual([
      "https://xn--4dbklvp7aj.xn--4dbrk0ce/guides",
      "https://xn--4dbklvp7aj.xn--4dbrk0ce/guides/a-guide",
    ]);
  });

  it("robots points at the sitemap and host", () => {
    const r = platformRobots(prod);
    expect(r.sitemap).toBe("https://xn--4dbklvp7aj.xn--4dbrk0ce/sitemap.xml");
    expect(r.host).toBe("https://xn--4dbklvp7aj.xn--4dbrk0ce");
  });

  it("JSON-LD has Organization, WebSite and FAQPage", () => {
    const ld = platformJsonLd([["ש?", "ת."]], prod);
    expect(ld.map((x) => x["@type"])).toEqual([
      "Organization",
      "WebSite",
      "FAQPage",
    ]);
    expect(ld[2]).toMatchObject({
      mainEntity: [{ name: "ש?", acceptedAnswer: { text: "ת." } }],
    });
  });

  it("serializeJsonLd cannot close the script tag", () => {
    const out = serializeJsonLd({ a: "</script><script>x</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual({ a: "</script><script>x</script>" });
  });

  it("wrapWords keeps words whole", () => {
    expect(wrapWords("אחת שתיים שלוש", 9)).toEqual(["אחת שתיים", "שלוש"]);
  });

  it("rtlLine reverses a Hebrew line for left-to-right layout", () => {
    expect(rtlLine("אבג")).toBe("גבא");
    expect(rtlLine("ב-2027")).toBe("2027-ב"); // numbers stay readable
  });
});
