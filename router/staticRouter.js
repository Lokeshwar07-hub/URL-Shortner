const express = require("express");
const router = express.Router();
const URL = require("../models/url");
const { connectToMongoose } = require("../connect");

router.get("/", async (req, res) => {
    if (!req.user) return res.redirect("/login");
    if (process.env.NODE_ENV === "development") console.info(`[request] GET / [dashboard] loading URLs for user ${req.user._id}`);
    await connectToMongoose();
    const allUrls = await URL.find({ createdBy: req.user._id }).sort({ createdAt: -1 });
    if (process.env.NODE_ENV === "development") console.info(`[request] GET / [dashboard] loaded ${allUrls.length} URLs`);
    return res.render("home", { urls: allUrls, createdId: req.query.created || null, error: null });
});

router.get("/signup", (req, res) => {
    return res.render("signup", { error: null });
});

router.get("/login", (req, res) => {
    if (req.user) return res.redirect("/");
    return res.render("login", { error: req.query.registered ? "Account created. Please log in." : null });
});

module.exports = router;
