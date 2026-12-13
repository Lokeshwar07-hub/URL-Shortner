const { getUser } = require("../services/auth");

function restrictedToLoggedinUserOnly(req, res, next) {
    const user = getUser(req.cookies.uid);
    if (!user) {
        res.clearCookie("uid", cookieOptions());
        return res.redirect("/login");
    }
    req.user = user;
    next();
}

function checkAuth(req, res, next) {
    req.user = getUser(req.cookies.uid);
    next();
}

function cookieOptions() {
    return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" };
}

module.exports = { restrictedToLoggedinUserOnly, checkAuth, cookieOptions };
