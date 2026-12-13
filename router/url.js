const express = require("express");
const router = express.Router();
const { handleGenerateNewShortURL, handleGetAnalytics, handleDeleteURL } = require("../controllers/url");

router.post("/", handleGenerateNewShortURL);
router.get("/analytics/:shortId", handleGetAnalytics);
router.post("/delete/:shortId", handleDeleteURL);

module.exports = router;
