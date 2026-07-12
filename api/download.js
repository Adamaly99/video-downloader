export default async function handler(req, res) {
    if (req.method !== "POST") {
        return res.status(405).json({ error: "Method not allowed" });
    }

    const { url, format } = req.body;

    if (!url || !format) {
        return res.status(400).json({ error: "URL and format required" });
    }

    try {
        // API service gratuit pour downloader vidéos
        const apiUrl = `https://api.allapi.cloud/api/download?url=${encodeURIComponent(url)}&type=${format}`;
        
        const response = await fetch(apiUrl);
        const data = await response.json();

        if (!data.success || !data.downloadUrl) {
            throw new Error("Download service unavailable");
        }

        return res.status(200).json({
            downloadUrl: data.downloadUrl,
            filename: data.filename || `video.${format}`
        });
    } catch (error) {
        return res.status(500).json({ error: error.message });
    }
}
