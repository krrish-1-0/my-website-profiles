const SITES = [
  { id: "tubegrid-pro", url: "https://tubegrid-pro.vercel.app" },
  { id: "dayframe", url: "https://dayframe-wheat.vercel.app/" },
  { id: "streamdesk-studio", url: "https://streamdesk-studio.vercel.app" },
  { id: "book-mode-reader", url: "https://book-mode-reader.vercel.app/" },
  { id: "voxrep", url: "https://voxrep.vercel.app/" },
  { id: "naam-jap-counter", url: "https://naam-jap-counter-nine.vercel.app/" },
  { id: "prana-sanctuary", url: "https://prana-sanctuary-ten.vercel.app/" },
  { id: "obsidian-board", url: "https://blackboard-studio-two.vercel.app/" },
  { id: "hit-chaturasi-fullstack-deck", url: "https://hit-chaturasi-fullstack-deck.vercel.app" },
  { id: "hit-chaturasi-prema-sagar", url: "https://hit-chaturasi-prema-sagar.vercel.app" },
  { id: "hit-chaturasi-divya-darshan", url: "https://hit-chaturasi-divya-darshan.vercel.app" },
  { id: "dayflow-habit-tracker", url: "https://dayflow-habit-tracker.vercel.app" },
  { id: "lumina-ai-search", url: "https://lumina-ai-search.vercel.app" },
  { id: "flexsheet-docs-react", url: "https://flexsheet-docs-react.vercel.app" },
  { id: "omnivault-react", url: "https://omnivault-react.vercel.app" },
  { id: "sadhana-wellness-suite", url: "https://sadhana-wellness-suite.vercel.app" },
  { id: "kaptan-workspace-os", url: "https://kaptan-workspace-os.vercel.app" },
  { id: "omniplay-chessmind-arena-pro", url: "https://omniplay-chessmind-arena-pro.vercel.app" },
  { id: "chess-mind-arena", url: "https://chess-mind-arena.vercel.app" },
  { id: "folio-notebook-studio", url: "https://folio-notebook-studio.vercel.app" },
  { id: "questions-hub", url: "https://krrish-clarity-hub.vercel.app" }
];

const ALLOWED_HOSTS = new Set(
  SITES.map((s) => {
    try {
      return new URL(s.url).hostname.toLowerCase();
    } catch {
      return "";
    }
  }).filter(Boolean)
);

function isApprovedUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === "https:" && ALLOWED_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

async function inspectSite(site) {
  if (!isApprovedUrl(site.url)) {
    return {
      id: site.id,
      url: site.url,
      ok: false,
      httpStatus: null,
      error: "URL not in allowlist",
      latencyMs: 0
    };
  }
  const startedAt = Date.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);
  try {
    // OWASP SSRF hardening: rebuild from static allowlist and disable blind redirect following
    let response = await fetch(site.url, {
      method: "HEAD",
      redirect: "manual",
      signal: controller.signal,
      headers: { "user-agent": "KaptanWebsiteDirectory/2.0" }
    });
    if (response.status >= 400 || response.status === 405) {
      response = await fetch(site.url, {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: { "user-agent": "KaptanWebsiteDirectory/2.0", range: "bytes=0-0" }
      });
      if (response.body) await response.body.cancel().catch(() => {});
    }
    const isSafeRedirect =
      response.status >= 300 &&
      response.status < 400 &&
      (() => {
        const loc = response.headers.get("location");
        if (!loc) return false;
        try {
          const resolved = new URL(loc, site.url);
          return isApprovedUrl(resolved.href);
        } catch {
          return false;
        }
      })();
    const ok = (response.status >= 200 && response.status < 300) || isSafeRedirect;
    return {
      id: site.id,
      url: site.url,
      ok,
      httpStatus: response.status,
      finalUrl: site.url,
      latencyMs: Date.now() - startedAt
    };
  } catch (error) {
    return {
      id: site.id,
      url: site.url,
      ok: false,
      httpStatus: null,
      error: error && error.name === "AbortError" ? "Timed out" : "Could not reach website",
      latencyMs: Date.now() - startedAt
    };
  } finally {
    clearTimeout(timer);
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const requestedId = typeof req.query.id === "string" ? req.query.id : "";
  const selected = requestedId ? SITES.filter((site) => site.id === requestedId) : SITES;
  if (requestedId && selected.length === 0) {
    return res.status(404).json({ error: "Website not found in the approved directory." });
  }
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const results = await Promise.all(selected.map(inspectSite));
  const online = results.filter((item) => item.ok).length;
  return res.status(200).json({
    checkedAt: new Date().toISOString(),
    total: results.length,
    online,
    issues: results.length - online,
    results
  });
};
