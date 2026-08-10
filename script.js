const API_BASE = "/api/download";

async function downloadVideo() {
    const url = document.getElementById("video-url").value.trim();
    const format = document.getElementById("format").value;
    const btn = document.getElementById("download-btn");

    if (!url) {
        showError("Please enter a URL");
        return;
    }

    if (!isValidUrl(url)) {
        showError("Invalid URL. Use YouTube, TikTok, or Instagram links.");
        return;
    }

    btn.disabled = true;
    document.getElementById("loading").style.display = "block";
    document.getElementById("result").style.display = "none";

    try {
        const response = await fetch(API_BASE, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ url, format })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.error || "Download failed");
        }

        showResult(data);
    } catch (error) {
        showError(error.message || "Unexpected error");
    } finally {
        btn.disabled = false;
        document.getElementById("loading").style.display = "none";
    }
}

function showError(message) {
    document.getElementById("status").textContent = "❌ " + message;
    document.getElementById("result").style.display = "block";
}

function isValidUrl(url) {
    const youtubeRegex = /^(https?:\/\/)?(www\.)?(youtube\.com|youtu\.be)/;
    const tiktokRegex = /^(https?:\/\/)?(www\.)?tiktok\.com/;
    const instagramRegex = /^(https?:\/\/)?(www\.)?instagram\.com/;
    return youtubeRegex.test(url) || tiktokRegex.test(url) || instagramRegex.test(url);
}

function showResult(data) {
    document.getElementById("status").textContent = "✅ Ready to download!";
    document.getElementById("download-link").href = data.downloadUrl;
    document.getElementById("download-link").download = data.filename || "video";
    document.getElementById("result").style.display = "block";
}

function resetForm() {
    document.getElementById("video-url").value = "";
    document.getElementById("format").value = "mp4";
    document.getElementById("result").style.display = "none";
}
