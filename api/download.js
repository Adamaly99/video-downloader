export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { url, format } = req.body || {};
  if (!url || !format) {
    return res.status(400).json({ error: "URL and format required" });
  }

  // helper: POST with timeout and retry/backoff
  async function postWithRetry(endpoint, body, attempts = 2, baseDelay = 800) {
    for (let i = 0; i <= attempts; i++) {
      const controller = new AbortController();
      const timeoutMs = 20_000; // 20s
      const timer = setTimeout(() => controller.abort(), timeoutMs);

      try {
        const r = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: controller.signal
        });
        clearTimeout(timer);
        return r;
      } catch (err) {
        clearTimeout(timer);
        // If last attempt, rethrow
        if (i === attempts) throw err;
        // Backoff
        await new Promise(r => setTimeout(r, baseDelay * Math.pow(2, i)));
      }
    }
  }

  try {
    const upstreamBody = {
      url,
      vCodec: format === "mp3" ? "h264" : "h264",
      aFormat: format === "mp3" ? "mp3" : "best",
      filenamePattern: "basic"
    };

    const upstreamRes = await postWithRetry("https://api.cobalt.tools/api/json", upstreamBody, 2, 800);

    let data;
    try {
      data = await upstreamRes.json();
    } catch (parseErr) {
      console.error("Upstream returned non-JSON response", { status: upstreamRes.status, statusText: upstreamRes.statusText });
      const text = await (async () => { try { return await upstreamRes.text(); } catch { return null; } })();
      console.error("Upstream raw response:", text && text.slice ? text.slice(0, 2000) : text);
      return res.status(502).json({ error: "Upstream service returned an unexpected response. Try again later." });
    }

    if (!upstreamRes.ok) {
      console.error("Upstream error for url=", url, { status: upstreamRes.status, statusText: upstreamRes.statusText, body: data });
      const upstreamMessage = data?.error || data?.message || "Service unavailable. Try another video.";
      if (upstreamRes.status === 429) return res.status(429).json({ error: upstreamMessage });
      if (upstreamRes.status >= 500) return res.status(503).json({ error: upstreamMessage });
      return res.status(502).json({ error: upstreamMessage });
    }

    if (!data || !data.url) {
      console.error("Upstream returned no download url", { body: data });
      return res.status(404).json({ error: "Video not found or unavailable." });
    }

    return res.status(200).json({ downloadUrl: data.url, filename: `video.${format}` });
  } catch (error) {
    console.error("Download handler caught error for url=", url);
    console.error("Error message:", error?.message);
    if (error?.stack) console.error(error.stack);
    if (error?.name === "AbortError" || /timeout/i.test(error?.message || "")) {
      return res.status(504).json({ error: "Upstream timed out. Try again later." });
    }
    return res.status(503).json({ error: "Service unavailable. Try another video." });
  }
}
