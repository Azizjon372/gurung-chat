// Google OAuth bilan ishlash uchun passport-config.
// Bu loyihada passport-google-oauth20 ishlatiladi.
// Qurilmalar: npm install passport passport-google-oauth20 express-session
//
// BU yerda placeholder: Google OAuth client ID va client secret berilmagan.
// Shuning uchun, to'liq implementatsiya berish uchun Google OAuth kalitlarini berish kerak.
// Loyihani ishga tushirish uchun:
// 1. Google Cloud Console da OAuth client yaratish
// 2. OAuth consent screen sozlamalash
// 3. redirect URI: http://localhost:7777/auth/google/callback (yoki server URL)
// 4. client ID va client secretni berish
//
// Quyida placeholder passport config berilgan.

module.exports = {
  // placeholder
  initGoogleOAuth: (app, passport, done) => {
    // passport va session sozlanmaganligi sababli, bu yerda placeholder qoldiramiz.
    // Foydalanuvchi Google OAuth bilan kirganda, callbackda foydalanuvchi topiladi yoki yaratiladi.
    // Bu loyihada User model email bilan tanilangan, shuning uchun Google email orqali topiladi.

    /*
     * Passport Google Strategy:
     * passport.use(new GoogleStrategy({
     *   clientID: GOOGLE_CLIENT_ID,
     *   clientSecret: GOOGLE_CLIENT_SECRET,
     *   callbackURL: "/auth/google/callback"
     * }, async (accessToken, refreshToken, profile, done) => {
     *   const email = profile.emails[0].value;
     *   let user = await User.findOne({ email });
     *   if (!user) {
     *     // yaratish (firstName, lastName, gender kerak)
     *     user = new User({
     *       firstName: profile.name.givenName || "Google",
     *       lastName: profile.name.familyName || "User",
     *       email,
     *       phoneNumber: profile.phoneNumbers?.[0]?.value || "",
     *       password: "google_temp",
     *       gender: "male",
     *     });
     *     await user.save();
     *   }
     *   return done(null, user);
     * }));
     *
     * app.get("/auth/google", passport.authenticate("google", { scope: ["profile", "email"] }));
     * app.get("/auth/google/callback", passport.authenticate("google", { failureRedirect: "/login" }), (req, res) => {
     *   // success, session yoki token yaratish
     *   res.redirect("/");
     * });
     */
    done();
  }
};
