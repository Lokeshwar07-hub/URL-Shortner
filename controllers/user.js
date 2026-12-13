const User = require("../models/user");
const { setUser, hashPassword, verifyPassword } = require("../services/auth");
const { cookieOptions } = require("../middleware/auth");

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function handleuserSignup(req, res) {
    const name = typeof req.body.name === "string" ? req.body.name.trim() : "";
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    if (!name || name.length > 100 || !emailPattern.test(email) || email.length > 254 || password.length < 10 || password.length > 128) {
        return res.status(400).render("signup", { error: "Enter a name, valid email, and password between 10 and 128 characters." });
    }
    try {
        await User.create({ name, email, password: await hashPassword(password) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).render("signup", { error: "Email already registered. Please log in." });
        throw error;
    }
    return res.redirect("/login?registered=1");
}

async function handleuserLogin(req, res) {
    const email = typeof req.body.email === "string" ? req.body.email.trim().toLowerCase() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await verifyPassword(password, user.password))) {
        return res.status(401).render("login", { error: "Invalid email or password." });
    }
    if (!user.password.startsWith("scrypt$")) {
        user.password = await hashPassword(password);
        await user.save();
    }
    res.cookie("uid", setUser(user), { ...cookieOptions(), maxAge: 7 * 24 * 60 * 60 * 1000 });
    return res.redirect("/");
}

function handleuserLogout(req, res) {
    res.clearCookie("uid", cookieOptions());
    return res.redirect("/login");
}

module.exports = { handleuserSignup, handleuserLogin, handleuserLogout };
