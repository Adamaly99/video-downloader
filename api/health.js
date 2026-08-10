export default async function handler(req, res) {
  try {
    const testBody = { url: "https://youtu.be/dQw4w9WgXcQ", vCodec: "h264", aFormat: "best", filenamePattern: "basic" };
    const r = await fetch("https://api.cobalt.tools/api/json", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(testBody)
    });
    return res.status(200).json({ upstreamStatus: r.status, ok: r.ok });
  } catch (e) {
    return res.status(502).json({ error: "Upstream unreachable", message: e.message });
  }
}
