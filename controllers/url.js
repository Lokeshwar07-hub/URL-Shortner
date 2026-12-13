const crypto = require("node:crypto");
const URL = require("../models/url");

function parseDestination(value) {
    if (typeof value !== "string" || value.length > 2048) return null;
    try {
        const parsed = new URLConstructor(value.trim());
        if (!["http:", "https:"].includes(parsed.protocol) || !parsed.hostname) return null;
        return parsed.toString();
    } catch { return null; }
}

const URLConstructor = global.URL;

async function handleGenerateNewShortURL(req, res) {
    const redirectURL = parseDestination(req.body.url);
    if (!redirectURL) return res.status(400).render("home", { urls: await URL.find({ createdBy: req.user._id }).sort({ createdAt: -1 }), error: "Enter a valid HTTP or HTTPS URL." });
    let created;
    for (let attempt = 0; attempt < 3; attempt += 1) {
        try {
            created = await URL.create({ shortId: crypto.randomBytes(5).toString("base64url"), redirectURL, createdBy: req.user._id });
            break;
        } catch (error) {
            if (error.code !== 11000 || attempt === 2) throw error;
        }
    }
    return res.redirect(`/?created=${encodeURIComponent(created.shortId)}`);
}

async function handleGetAnalytics(req, res) {
    const result = await URL.findOne({ shortId: req.params.shortId, createdBy: req.user._id });
    if (!result) return res.status(404).json({ error: "Short URL not found" });
    const data = { shortId: result.shortId, redirectURL: result.redirectURL, createdAt: result.createdAt, totalClicks: result.visitHistory.length, analytics: result.visitHistory };
    if (req.accepts(["html", "json"]) === "html") return res.render("analytics", data);
    return res.json(data);
}

async function handleDeleteURL(req, res) {
    const result = await URL.deleteOne({ shortId: req.params.shortId, createdBy: req.user._id });
    if (!result.deletedCount) return res.status(404).json({ error: "Short URL not found" });
    return res.redirect("/");
}

module.exports = { handleGenerateNewShortURL, handleGetAnalytics, handleDeleteURL, parseDestination };
