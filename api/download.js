export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { url, format } = req.body;

    if (!url || !format) {
        return res.status(400).json({ error: "URL and format required" });
    }

    try {
        // Cobalt.tools API - gratuit, YouTube/TikTok/Instagram
        const response = await fetch("https://api.cobalt.tools/api/json", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                url: url,
                vCodec: format === "mp3" ? "h264" : "h264",
                aFormat: format === "mp3" ? "mp3" : "best",
                filenamePattern: "basic"
            })
        });

        const data = await response.json();

        if (!data.url) {
            throw new Error("Video not found or unavailable");
        }

        return res.status(200).json({
            downloadUrl: data.url,
            filename: `video.${format}`
        });
    } catch (error) {
        return res.status(500).json({ error: "Service unavailable. Try another video." });
    }
}
