const express = require("express");
const passport = require("passport");

const router = express.Router();

// GOOGLE
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

router.get(
  "/google/callback",
  passport.authenticate("google", { failureRedirect: process.env.CLIENT_URL + "/student-login" }),
  (req, res) => {
    const user = req.user;

    const redirect = `${process.env.CLIENT_URL}/social-login-success?fullname=${encodeURIComponent(
      user.fullname
    )}&email=${encodeURIComponent(user.email)}&profilePic=${encodeURIComponent(
      user.profilePic
    )}`;

    res.redirect(redirect);
  }
);

// GITHUB
router.get("/github", passport.authenticate("github", { scope: ["user:email"] }));

router.get(
  "/github/callback",
  passport.authenticate("github", { failureRedirect: process.env.CLIENT_URL + "/student-login" }),
  (req, res) => {
    const user = req.user;

    const redirect = `${process.env.CLIENT_URL}/social-login-success?fullname=${encodeURIComponent(
      user.fullname
    )}&email=${encodeURIComponent(user.email)}&profilePic=${encodeURIComponent(
      user.profilePic
    )}`;

    res.redirect(redirect);
  }
);

// LINKEDIN
router.get("/linkedin", passport.authenticate("linkedin"));

router.get(
  "/linkedin/callback",
  passport.authenticate("linkedin", { failureRedirect: process.env.CLIENT_URL + "/student-login" }),
  (req, res) => {
    const user = req.user;

    const redirect = `${process.env.CLIENT_URL}/social-login-success?fullname=${encodeURIComponent(
      user.fullname
    )}&email=${encodeURIComponent(user.email)}&profilePic=${encodeURIComponent(
      user.profilePic
    )}`;

    res.redirect(redirect);
  }
);

module.exports = router;
