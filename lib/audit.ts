import * as cheerio from "cheerio";
import type { CheerioAPI } from "cheerio";
import {
  buildCheck,
  fetchWithTimeout,
  getHeader,
  normalizeUrl,
  overallScore,
  scoreFromChecks,
} from "./audit-utils";
import { fetchPageSpeedMetrics } from "./pagespeed";
import { generateRecommendations } from "./recommendations";
import type { AuditCheck, AuditResult } from "./types";

interface PageContext {
  $: CheerioAPI;
  html: string;
  url: URL;
  finalUrl: string;
  origin: string;
  headers: Headers;
  responseTimeMs: number;
  pageSizeKb: number;
}

function resolveLinks(
  $: CheerioAPI,
  pageUrl: URL
): { internal: number; external: number } {
  const host = pageUrl.hostname.replace(/^www\./, "");
  let internal = 0;
  let external = 0;

  $("a[href]").each((_, el) => {
    const href = $(el).attr("href")?.trim();
    if (!href || href.startsWith("#") || href.startsWith("javascript:")) return;
    try {
      const link = new URL(href, pageUrl.toString());
      const linkHost = link.hostname.replace(/^www\./, "");
      if (linkHost === host || linkHost.endsWith(`.${host}`)) internal++;
      else if (link.protocol.startsWith("http")) external++;
    } catch {
      // skip invalid
    }
  });

  return { internal, external };
}

function runSeoChecks(ctx: PageContext): AuditCheck[] {
  const { $, url } = ctx;
  const checks: AuditCheck[] = [];

  const title =
    $("title").first().text().trim() ||
    $('meta[property="og:title"]').attr("content")?.trim() ||
    "";
  const titleIssues: string[] = [];
  const titleRecs: string[] = [];
  if (!title) {
    titleIssues.push("Missing title tag.");
    titleRecs.push("Add a unique title (50–60 characters) with your primary keyword.");
  } else if (title.length < 30) {
    titleIssues.push(`Title is short (${title.length} chars).`);
    titleRecs.push("Expand the title toward 50–60 characters for better CTR.");
  } else if (title.length > 60) {
    titleIssues.push(`Title may truncate (${title.length} chars).`);
    titleRecs.push("Keep the title under 60 characters.");
  }
  checks.push(
    buildCheck(
      "title-tag",
      "Title Tag",
      "seo",
      !title ? "fail" : titleIssues.length ? "warning" : "pass",
      titleIssues,
      titleRecs.length ? titleRecs : ["Title tag looks good."],
      { length: title.length }
    )
  );

  const metaDesc = $('meta[name="description"]').attr("content")?.trim() || "";
  const descIssues: string[] = [];
  const descRecs: string[] = [];
  if (!metaDesc) {
    descIssues.push("Missing meta description.");
    descRecs.push("Add a meta description (150–160 characters) with a clear CTA.");
  } else if (metaDesc.length < 120) {
    descIssues.push(`Description short (${metaDesc.length} chars).`);
    descRecs.push("Aim for 150–160 characters.");
  } else if (metaDesc.length > 160) {
    descIssues.push(`Description may truncate (${metaDesc.length} chars).`);
    descRecs.push("Trim to 160 characters or fewer.");
  }
  checks.push(
    buildCheck(
      "meta-description",
      "Meta Description",
      "seo",
      !metaDesc ? "fail" : descIssues.length ? "warning" : "pass",
      descIssues,
      descRecs.length ? descRecs : ["Meta description length is appropriate."],
      { length: metaDesc.length }
    )
  );

  const h1Count = $("h1").length;
  const h1Issues: string[] = [];
  const h1Recs: string[] = [];
  if (h1Count === 0) {
    h1Issues.push("No H1 found.");
    h1Recs.push("Add one H1 describing the main topic.");
  } else if (h1Count > 1) {
    h1Issues.push(`${h1Count} H1 tags found.`);
    h1Recs.push("Use a single H1; structure subsections with H2–H6.");
  }
  checks.push(
    buildCheck(
      "h1-count",
      "H1 Count",
      "seo",
      h1Count === 1 ? "pass" : h1Count === 0 ? "fail" : "warning",
      h1Issues,
      h1Recs.length ? h1Recs : ["Single H1 detected — good structure."],
      { count: h1Count }
    )
  );

  const h2Count = $("h2").length;
  const h2Issues: string[] = [];
  const h2Recs: string[] = [];
  if (h2Count === 0) {
    h2Issues.push("No H2 headings found.");
    h2Recs.push("Add H2s to break content into scannable sections.");
  }
  checks.push(
    buildCheck(
      "h2-count",
      "H2 Count",
      "seo",
      h2Count >= 1 ? "pass" : "warning",
      h2Issues,
      h2Recs.length ? h2Recs : [`${h2Count} H2 headings support content hierarchy.`],
      { count: h2Count }
    )
  );

  const canonical = $('link[rel="canonical"]').attr("href")?.trim() || "";
  const canonIssues: string[] = [];
  const canonRecs: string[] = [];
  if (!canonical) {
    canonIssues.push("No canonical tag.");
    canonRecs.push('Add <link rel="canonical" href="..."> to avoid duplicate content.');
  } else {
    try {
      const c = new URL(canonical, url.toString());
      if (c.hostname.replace(/^www\./, "") !== url.hostname.replace(/^www\./, "")) {
        canonIssues.push("Canonical points to a different host.");
        canonRecs.push("Align canonical with your preferred domain version.");
      }
    } catch {
      canonIssues.push("Invalid canonical URL.");
      canonRecs.push("Use a valid absolute canonical URL.");
    }
  }
  checks.push(
    buildCheck(
      "canonical-tag",
      "Canonical Tag",
      "seo",
      !canonical ? "fail" : canonIssues.length ? "warning" : "pass",
      canonIssues,
      canonRecs.length ? canonRecs : ["Canonical tag is present."],
      { href: canonical || "—" }
    )
  );

  const ogTags = ["og:title", "og:description", "og:image", "og:url"];
  const ogPresent = ogTags.filter(
    (p) => $(`meta[property="${p}"]`).attr("content")?.trim()
  );
  const ogIssues: string[] = [];
  const ogRecs: string[] = [];
  if (ogPresent.length < 3) {
    ogIssues.push(
      `Only ${ogPresent.length}/${ogTags.length} key Open Graph tags found.`
    );
    ogRecs.push(
      "Add og:title, og:description, og:image, and og:url for rich social previews."
    );
  }
  checks.push(
    buildCheck(
      "open-graph",
      "Open Graph Tags",
      "seo",
      ogPresent.length >= 3 ? "pass" : ogPresent.length >= 1 ? "warning" : "fail",
      ogIssues,
      ogRecs.length
        ? ogRecs
        : ["Open Graph tags are well configured."],
      { found: ogPresent.join(", ") || "none" }
    )
  );

  const twitterCard = $('meta[name="twitter:card"]').attr("content")?.trim();
  const twitterTitle = $('meta[name="twitter:title"]').attr("content")?.trim();
  const twIssues: string[] = [];
  const twRecs: string[] = [];
  if (!twitterCard) {
    twIssues.push("Missing twitter:card meta tag.");
    twRecs.push('Add <meta name="twitter:card" content="summary_large_image">.');
  }
  if (!twitterTitle && !title) {
    twIssues.push("Missing twitter:title.");
    twRecs.push("Add twitter:title (or ensure og:title is set).");
  }
  checks.push(
    buildCheck(
      "twitter-cards",
      "Twitter Cards",
      "seo",
      !twitterCard ? "fail" : twIssues.length ? "warning" : "pass",
      twIssues,
      twRecs.length ? twRecs : ["Twitter Card tags detected."],
      { card: twitterCard || "—" }
    )
  );

  const images = $("img");
  const imgTotal = images.length;
  let missingAlt = 0;
  images.each((_, el) => {
    const alt = $(el).attr("alt");
    if (alt === undefined || alt.trim() === "") missingAlt++;
  });
  const altPct = imgTotal ? Math.round(((imgTotal - missingAlt) / imgTotal) * 100) : 100;
  const altIssues: string[] = [];
  const altRecs: string[] = [];
  if (imgTotal > 0 && missingAlt > 0) {
    altIssues.push(`${missingAlt} of ${imgTotal} images missing alt text.`);
    altRecs.push("Add descriptive alt attributes for accessibility and image SEO.");
  }
  checks.push(
    buildCheck(
      "image-alt",
      "Image Alt Attributes",
      "seo",
      imgTotal === 0
        ? "warning"
        : missingAlt === 0
          ? "pass"
          : missingAlt / imgTotal > 0.3
            ? "fail"
            : "warning",
      altIssues,
      altRecs.length ? altRecs : ["All images have alt attributes."],
      { total: imgTotal, missingAlt, coverage: `${altPct}%` }
    )
  );

  const { internal, external } = resolveLinks($, url);
  const intIssues: string[] = [];
  const intRecs: string[] = [];
  if (internal < 3) {
    intIssues.push(`Only ${internal} internal links detected.`);
    intRecs.push("Strengthen internal linking to important pages and hub content.");
  }
  checks.push(
    buildCheck(
      "internal-links",
      "Internal Links",
      "seo",
      internal >= 5 ? "pass" : internal >= 2 ? "warning" : "fail",
      intIssues,
      intRecs.length ? intRecs : [`${internal} internal links support site architecture.`],
      { count: internal }
    )
  );

  const extIssues: string[] = [];
  const extRecs: string[] = [];
  if (external === 0 && internal > 0) {
    extRecs.push("No external links — acceptable for landing pages.");
  }
  checks.push(
    buildCheck(
      "external-links",
      "External Links",
      "seo",
      "pass",
      extIssues,
      extRecs.length
        ? extRecs
        : [
            `${external} external links found. Use rel="noopener" on third-party targets.`,
          ],
      { count: external }
    )
  );

  return checks;
}

async function runTechnicalChecks(ctx: PageContext): Promise<AuditCheck[]> {
  const { $, url, origin, headers, finalUrl } = ctx;
  const checks: AuditCheck[] = [];

  let robotsStatus: AuditCheck["status"] = "fail";
  const robotsIssues: string[] = [];
  const robotsRecs: string[] = [];
  try {
    const robotsRes = await fetchWithTimeout(`${origin}/robots.txt`);
    if (robotsRes.ok && (await robotsRes.text()).trim()) {
      robotsStatus = "pass";
      robotsRecs.push("robots.txt is accessible.");
    } else if (robotsRes.ok) {
      robotsStatus = "warning";
      robotsIssues.push("robots.txt is empty.");
      robotsRecs.push("Add crawl rules and sitemap reference.");
    } else {
      robotsIssues.push(`HTTP ${robotsRes.status} for robots.txt.`);
      robotsRecs.push("Publish robots.txt at your domain root.");
    }
  } catch {
    robotsIssues.push("robots.txt not reachable.");
    robotsRecs.push("Create robots.txt to guide search engine crawlers.");
  }
  checks.push(
    buildCheck("robots-txt", "robots.txt", "technical", robotsStatus, robotsIssues, robotsRecs)
  );

  let sitemapFound = false;
  for (const path of ["/sitemap.xml", "/sitemap_index.xml", "/sitemap-index.xml"]) {
    try {
      const res = await fetchWithTimeout(`${origin}${path}`);
      if (res.ok) {
        const body = await res.text();
        if (body.includes("<urlset") || body.includes("<sitemapindex")) {
          sitemapFound = true;
          break;
        }
      }
    } catch {
      // continue
    }
  }
  checks.push(
    buildCheck(
      "sitemap",
      "sitemap.xml",
      "technical",
      sitemapFound ? "pass" : "fail",
      sitemapFound ? [] : ["No valid XML sitemap at common paths."],
      sitemapFound
        ? ["Submit sitemap in Google Search Console."]
        : ["Generate and submit an XML sitemap."]
    )
  );

  const isHttps = url.protocol === "https:";
  checks.push(
    buildCheck(
      "https",
      "HTTPS",
      "technical",
      isHttps ? "pass" : "fail",
      isHttps ? [] : ["Site not served over HTTPS."],
      isHttps
        ? ["HTTPS enabled."]
        : ["Install SSL and redirect HTTP to HTTPS."]
    )
  );

  const redirectIssues: string[] = [];
  const redirectRecs: string[] = [];
  const inputHost = url.hostname.replace(/^www\./, "");
  const finalHost = new URL(finalUrl).hostname.replace(/^www\./, "");
  const httpVersion = url.protocol === "https:" ? url.toString().replace("https:", "http:") : null;

  if (inputHost !== finalHost) {
    redirectIssues.push(`Final URL host differs (${finalHost}).`);
    redirectRecs.push("Ensure redirects consolidate to your canonical domain (www vs non-www).");
  }

  if (httpVersion) {
    try {
      const httpRes = await fetchWithTimeout(httpVersion, { redirect: "manual" });
      if (httpRes.status >= 300 && httpRes.status < 400) {
        redirectRecs.push("HTTP redirects to HTTPS — good.");
      } else if (httpRes.ok) {
        redirectIssues.push("HTTP version accessible without redirect to HTTPS.");
        redirectRecs.push("Force 301 redirect from HTTP to HTTPS.");
      }
    } catch {
      // ignore
    }
  }

  checks.push(
    buildCheck(
      "redirects",
      "Redirects",
      "technical",
      redirectIssues.length ? "warning" : "pass",
      redirectIssues,
      redirectRecs.length ? redirectRecs : ["Redirect chain appears healthy."],
      { finalUrl }
    )
  );

  const robotsMeta = $('meta[name="robots"]').attr("content")?.toLowerCase() || "";
  const xRobots = getHeader(headers, "x-robots-tag")?.toLowerCase() || "";
  const noindex =
    robotsMeta.includes("noindex") || xRobots.includes("noindex");
  const indexIssues: string[] = [];
  const indexRecs: string[] = [];
  if (noindex) {
    indexIssues.push("Page is set to noindex.");
    indexRecs.push("Remove noindex if this page should appear in search results.");
  }
  checks.push(
    buildCheck(
      "indexability",
      "Indexability",
      "technical",
      noindex ? "fail" : "pass",
      indexIssues,
      indexRecs.length ? indexRecs : ["Page is indexable (no noindex detected)."]
    )
  );

  const jsonLd = $('script[type="application/ld+json"]');
  const schemaTypes: string[] = [];
  jsonLd.each((_, el) => {
    try {
      const data = JSON.parse($(el).html() || "{}");
      const type = data["@type"] || data["@graph"]?.[0]?.["@type"];
      if (type) schemaTypes.push(String(type));
    } catch {
      // invalid json-ld
    }
  });
  const microdata = $("[itemtype]").length;
  const hasStructured = schemaTypes.length > 0 || microdata > 0;
  checks.push(
    buildCheck(
      "structured-data",
      "Structured Data",
      "technical",
      hasStructured ? "pass" : "warning",
      hasStructured ? [] : ["No JSON-LD or microdata detected."],
      hasStructured
        ? [`Schema types: ${schemaTypes.join(", ") || "microdata"}.`]
        : [
            "Add JSON-LD (Organization, WebSite, Article, Product, etc.) for rich results.",
          ],
      { types: schemaTypes.join(", ") || "none" }
    )
  );

  return checks;
}

function runSecurityChecks(ctx: PageContext): AuditCheck[] {
  const { url, headers } = ctx;
  const checks: AuditCheck[] = [];

  const isHttps = url.protocol === "https:";
  checks.push(
    buildCheck(
      "ssl",
      "SSL",
      "security",
      isHttps ? "pass" : "fail",
      isHttps ? [] : ["SSL/TLS not in use."],
      isHttps
        ? ["Valid HTTPS connection."]
        : ["Deploy a valid SSL certificate."]
    )
  );

  const securityHeaderNames = [
    "strict-transport-security",
    "x-content-type-options",
    "x-frame-options",
    "content-security-policy",
    "referrer-policy",
  ];
  const present = securityHeaderNames.filter((h) => getHeader(headers, h));
  const secIssues: string[] = [];
  const secRecs: string[] = [];
  if (present.length < 2) {
    secIssues.push(`Only ${present.length}/${securityHeaderNames.length} recommended security headers.`);
    secRecs.push(
      "Add X-Content-Type-Options, Referrer-Policy, and other baseline security headers."
    );
  }
  checks.push(
    buildCheck(
      "security-headers",
      "Security Headers",
      "security",
      present.length >= 3 ? "pass" : present.length >= 1 ? "warning" : "fail",
      secIssues,
      secRecs.length
        ? secRecs
        : [`${present.length} security headers detected.`],
      { present: present.join(", ") || "none" }
    )
  );

  const hsts = getHeader(headers, "strict-transport-security");
  checks.push(
    buildCheck(
      "hsts",
      "HSTS",
      "security",
      hsts ? "pass" : isHttps ? "warning" : "fail",
      hsts ? [] : ["Strict-Transport-Security header not set."],
      hsts
        ? ["HSTS is configured."]
        : ["Enable HSTS to force HTTPS in browsers."],
      { value: hsts || "—" }
    )
  );

  const xfo = getHeader(headers, "x-frame-options");
  const cspFrame = getHeader(headers, "content-security-policy")?.includes("frame-ancestors");
  checks.push(
    buildCheck(
      "x-frame-options",
      "X-Frame-Options",
      "security",
      xfo || cspFrame ? "pass" : "warning",
      xfo || cspFrame ? [] : ["Clickjacking protection header missing."],
      xfo || cspFrame
        ? ["Frame embedding is restricted."]
        : ['Set X-Frame-Options: SAMEORIGIN or CSP frame-ancestors.'],
      { value: xfo || (cspFrame ? "CSP frame-ancestors" : "—") }
    )
  );

  const csp = getHeader(headers, "content-security-policy");
  checks.push(
    buildCheck(
      "content-security-policy",
      "Content-Security-Policy",
      "security",
      csp ? "pass" : "warning",
      csp ? [] : ["No Content-Security-Policy header."],
      csp
        ? ["CSP is active — review policy for XSS protection."]
        : [
            "Implement a strict CSP to mitigate XSS and unauthorized resource loads.",
          ],
      { configured: Boolean(csp) }
    )
  );

  return checks;
}

export async function runWebsiteAudit(inputUrl: string): Promise<AuditResult> {
  const url = normalizeUrl(inputUrl);
  const origin = url.origin;
  const start = Date.now();

  const pageResponse = await fetchWithTimeout(url.toString());
  const responseTimeMs = Date.now() - start;

  if (!pageResponse.ok) {
    throw new Error(
      `Could not fetch the website (HTTP ${pageResponse.status}). Check the URL and try again.`
    );
  }

  const html = await pageResponse.text();
  const pageSizeKb = Math.round(new TextEncoder().encode(html).length / 1024);
  const finalUrl = pageResponse.url || url.toString();
  const $ = cheerio.load(html);

  const ctx: PageContext = {
    $,
    html,
    url,
    finalUrl,
    origin,
    headers: pageResponse.headers,
    responseTimeMs,
    pageSizeKb,
  };

  const [seo, technical, security, performance] = await Promise.all([
    Promise.resolve(runSeoChecks(ctx)),
    runTechnicalChecks(ctx),
    Promise.resolve(runSecurityChecks(ctx)),
    fetchPageSpeedMetrics(url.toString(), { responseTimeMs, pageSizeKb }),
  ]);

  const seoScore = scoreFromChecks(seo);
  const technicalScore = scoreFromChecks(technical);
  const securityScore = scoreFromChecks(security);
  const performanceScore = performance.score;

  const recommendations = generateRecommendations(
    seo,
    technical,
    security,
    performance
  );

  return {
    url: url.toString(),
    finalUrl,
    overallScore: overallScore(
      seoScore,
      performanceScore,
      technicalScore,
      securityScore
    ),
    seoScore,
    performanceScore,
    technicalScore,
    securityScore,
    seo,
    technical,
    security,
    performance,
    recommendations,
    auditedAt: new Date().toISOString(),
    responseTimeMs,
    pageSizeKb,
  };
}
