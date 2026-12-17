// Temporary diagnostic probe — reproduces the app's auth call using the
// same installed library. Delete after use.
const { createClient } = require("@supabase/supabase-js");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

console.log("URL present:", !!url, "| KEY present:", !!key);
console.log("URL value:", url);
console.log("KEY prefix:", key ? key.slice(0, 18) + "…" : "(missing)");

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

(async () => {
  try {
    const { error } = await supabase.auth.signInWithPassword({
      email: "probe@example.com",
      password: "wrongpassword123",
    });
    if (error) {
      console.log("RESULT error.message:", error.message);
      console.log("RESULT error.status :", error.status);
      console.log("RESULT error.code   :", error.code);
      console.log("RESULT error.name   :", error.name);
    } else {
      console.log("RESULT: unexpected success");
    }
  } catch (e) {
    console.log("THREW:", e && e.message);
  }
})();
