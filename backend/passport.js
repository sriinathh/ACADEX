const passport = require("passport");
const GoogleStrategy = require("passport-google-oauth20").Strategy;
const GitHubStrategy = require("passport-github2").Strategy;
const LinkedInStrategy = require("passport-linkedin-oauth2").Strategy;

// ===============================
//  SERIALIZE / DESERIALIZE USER
// ===============================
passport.serializeUser((user, done) => {
  done(null, user);
});

passport.deserializeUser((obj, done) => {
  done(null, obj);
});

// ===============================
//  GOOGLE STRATEGY
// ===============================
passport.use(
  new GoogleStrategy(
    {
      clientID: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_URL}/auth/google/callback`,
    },
    (accessToken, refreshToken, profile, done) => {
      const user = {
        fullname: profile.displayName,
        email: profile.emails?.[0]?.value,
        profilePic: profile.photos?.[0]?.value,
        provider: "google",
      };
      return done(null, user);
    }
  )
);

// ===============================
//  GITHUB STRATEGY
// ===============================
passport.use(
  new GitHubStrategy(
    {
      clientID: process.env.GITHUB_CLIENT_ID,
      clientSecret: process.env.GITHUB_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_URL}/auth/github/callback`,
    },
    (accessToken, refreshToken, profile, done) => {
      const user = {
        fullname: profile.displayName || profile.username,
        email: profile.emails?.[0]?.value, // GitHub sometimes does not return email
        profilePic: profile.photos?.[0]?.value,
        provider: "github",
      };
      return done(null, user);
    }
  )
);

// ===============================
//  LINKEDIN STRATEGY
// ===============================
passport.use(
  new LinkedInStrategy(
    {
      clientID: process.env.LI_CLIENT_ID,
      clientSecret: process.env.LI_CLIENT_SECRET,
      callbackURL: `${process.env.SERVER_URL}/auth/linkedin/callback`,
      scope: ["r_liteprofile", "r_emailaddress"],
    },
    (accessToken, refreshToken, profile, done) => {
      const user = {
        fullname: profile.displayName,
        email: profile.emails?.[0]?.value,
        profilePic: profile.photos?.[0]?.value,
        provider: "linkedin",
      };
      return done(null, user);
    }
  )
);

module.exports = passport;
