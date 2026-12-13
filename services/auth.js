const crypto = require("node:crypto");
const jwt = require("jsonwebtoken");

function getSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) throw new Error("JWT_SECRET must be set to at least 32 characters");
    return secret;
}

function setUser(user) {
    return jwt.sign({ sub: String(user._id), email: user.email }, getSecret(), {
        expiresIn: process.env.JWT_EXPIRES_IN || "7d",
        issuer: "url-shortener",
        audience: "url-shortener-app",
    });
}

function getUser(token) {
    if (!token) return null;
    try {
        const payload = jwt.verify(token, getSecret(), { issuer: "url-shortener", audience: "url-shortener-app" });
        return { _id: payload.sub, email: payload.email };
    } catch {
        return null;
    }
}

function hashPassword(password) {
    return new Promise((resolve, reject) => {
        const salt = crypto.randomBytes(16);
        crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, key) => {
            if (err) return reject(err);
            resolve(`scrypt$16384$8$1$${salt.toString("base64url")}$${key.toString("base64url")}`);
        });
    });
}

async function verifyPassword(password, encoded) {
    const [algorithm, n, r, p, saltText, keyText] = String(encoded).split("$");
    // One-time compatibility path for accounts created before password hashing was added.
    if (algorithm !== "scrypt") {
        const a = Buffer.from(String(password));
        const b = Buffer.from(String(encoded));
        return a.length === b.length && crypto.timingSafeEqual(a, b);
    }
    if (!saltText || !keyText) return false;
    const expected = Buffer.from(keyText, "base64url");
    const actual = await new Promise((resolve, reject) => crypto.scrypt(password, Buffer.from(saltText, "base64url"), expected.length, { N: Number(n), r: Number(r), p: Number(p) }, (err, key) => err ? reject(err) : resolve(key)));
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

module.exports = { setUser, getUser, hashPassword, verifyPassword };
