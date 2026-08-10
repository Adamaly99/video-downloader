export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { url, format } = req.body || {};

  if (!url || !format) {
    return res.status(400).json({ error: "URL and format required" });
  }

  try {
    // Call upstream service (Cobalt.tools)
    const upstreamRes = await fetch("https://api.cobalt.tools/api/json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        url: url,
        vCodec: format === "mp3" ? "h264" : "h264",
        aFormat: format === "mp3" ? "mp3" : "best",
        filenamePattern: "basic"
      })
    });

    let data;
    try {
      data = await upstreamRes.json();
    } catch (parseErr) {
      // Upstream returned non-JSON (or empty) response
      console.error("Upstream returned non-JSON response", { status: upstreamRes.status, statusText: upstreamRes.statusText });
      const text = await (async () => {
        try { return await upstreamRes.text(); } catch { return null; }
      })();
      console.error("Upstream raw response:", text && text.slice ? text.slice(0, 2000) : text);
      return res.status(502).json({ error: "Upstream service returned an unexpected response. Try again later." });
    }

    // Log upstream non-ok responses
    if (!upstreamRes.ok) {
      console.error("Upstream error for url=", url, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        body: data
      });

      const upstreamMessage = data?.error || data?.message || null;
      const clientMessage = upstreamMessage || "Service unavailable. Try another video.";

      if (upstreamRes.status === 429) {
        return res.status(429).json({ error: clientMessage });
      }
      if (upstreamRes.status >= 500) {
        return res.status(503).json({ error: clientMessage });
      }
      return res.status(502).json({ error: clientMessage });
    }

    if (!data || !data.url) {
      console.error("Upstream returned no download url", { body: data });
      return res.status(404).json({ error: "Video not found or unavailable." });
    }

    return res.status(200).json({
      downloadUrl: data.url,
      filename: `video.${format}`
    });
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
