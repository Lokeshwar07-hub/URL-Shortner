const express = require("express");
const cookieParser = require("cookie-parser");
const { connectToMongoose } = require("./connect");
const { restrictedToLoggedinUserOnly, checkAuth } = require("./middleware/auth");
const URL = require("./models/url");
const staticRoute = require("./router/staticRouter");
const urlRoute = require("./router/url");
const userRoute = require("./router/user");
const { parseDestination } = require("./controllers/url");

const app = express();
const attempts = new Map();
function authRateLimit(req, res, next) {
    const now = Date.now();
    const key = `${req.ip}:${req.path}`;
    const current = attempts.get(key);
    if (!current || now - current.start > 15 * 60 * 1000) attempts.set(key, { start: now, count: 1 });
    else if (++current.count > 10) return res.status(429).send("Too many attempts. Please try again later.");
    next();
}

app.set("trust proxy", 1);
app.set("view engine", "ejs");
// Express resolves this relative to the project working directory in Node.
// Workers override app.render and load these templates from the VIEWS binding.
app.set("views", "views");
app.disable("x-powered-by");
app.use((req, res, next) => {
    if (process.env.NODE_ENV === "development") console.info(`[express] ${req.method} ${req.originalUrl}: security headers`);
    res.set("X-Content-Type-Options", "nosniff");
    res.set("X-Frame-Options", "DENY");
    res.set("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
});
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: false, limit: "10kb" }));
app.use(cookieParser());
app.use((req, res, next) => {
    if (process.env.NODE_ENV === "development") console.info(`[express] ${req.method} ${req.originalUrl}: parsed body and cookies`);
    next();
});
async function requireDatabase(req, res, next) {
    const stage = `${req.method} ${req.originalUrl} [database]`;
    try {
        if (process.env.NODE_ENV === "development") console.info(`[request] ${stage}: connecting`);
        await connectToMongoose();
        app.locals.PUBLIC_BASE_URL = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get("host")}`;
        if (process.env.NODE_ENV === "development") console.info(`[request] ${stage}: connected (state=${require("mongoose").connection.readyState})`);
        next();
    } catch (error) {
        if (process.env.NODE_ENV === "development") console.error(`[request] ${stage}: failed`, error.stack || error);
        next(error);
    }
}

app.use("/url", restrictedToLoggedinUserOnly, requireDatabase, urlRoute);
app.use("/user", (req, res, next) => ["/", "/login"].includes(req.path) && req.method === "POST" ? authRateLimit(req, res, next) : next(), requireDatabase, userRoute);
app.use("/", checkAuth, staticRoute);

app.get("/:shortId", requireDatabase, async (req, res) => {
    const entry = await URL.findOneAndUpdate({ shortId: req.params.shortId }, { $push: { visitHistory: { timestamp: Date.now() } } });
    if (!entry) return res.status(404).render("not-found");
    if (!parseDestination(entry.redirectURL)) return res.status(410).send("This short link has an invalid destination.");
    return res.redirect(302, entry.redirectURL);
});

app.use((req, res) => res.status(404).send("Page not found"));
app.use((err, req, res, next) => {
    if (process.env.NODE_ENV === "development") {
        console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} failed`);
        console.error(err.stack || err);
        console.error(`Mongoose connection state=${require("mongoose").connection.readyState}`);
    } else {
        console.error(`${req.method} ${req.originalUrl} failed: ${err.name || "Error"}`);
    }
    if (res.headersSent) return next(err);
    if (err.type === "entity.too.large") return res.status(413).send("Request too large");
    return res.status(500).send("Something went wrong. Please try again.");
});

module.exports = app;
