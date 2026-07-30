// Savannah — order server
// Completes card charges that the Yoco popup tokenized in the browser.
//
// Why this file exists:
// Yoco's client-side popup only ever sees your PUBLIC key and produces a
// one-time card token. Actually moving money into your bank account requires
// calling Yoco's charge endpoint from a server you control, using your
// SECRET key. That secret key must never be shipped to the browser.
//
// Setup:
//   1. npm install express cors dotenv node-fetch@2
//   2. Create a .env file (see .env.example) with your real YOCO_SECRET_KEY
//   3. node server.js
//   4. Point the app's fetch("/api/charge") call at this server (same origin,
//      or update the URL in public/app.js if hosted separately)
//
// Linking to your actual bank account happens on Yoco's side, not in this
// code: log into your Yoco merchant dashboard -> Settings -> Settlement
// account, and add your business bank account there. Once verified, Yoco
// pays out charges made with your live secret key into that account on
// their normal settlement schedule.

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const fetch = require("node-fetch");

const app = express();
app.use(cors());
app.use(express.json());

const YOCO_SECRET_KEY = process.env.YOCO_SECRET_KEY; // sk_test_... or sk_live_...

app.post("/api/charge", async (req, res) => {
  const { token, amountInCents } = req.body;

  if (!YOCO_SECRET_KEY) {
    return res.status(500).json({ error: "Server is missing YOCO_SECRET_KEY. See .env.example." });
  }
  if (!token || !amountInCents) {
    return res.status(400).json({ error: "Missing token or amountInCents." });
  }

  try {
    const yocoRes = await fetch("https://online.yoco.com/v1/charges/", {
      method: "POST",
      headers: {
        "X-Auth-Secret-Key": YOCO_SECRET_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        token,
        amountInCents,
        currency: "ZAR",
      }),
    });

    const data = await yocoRes.json();

    if (!yocoRes.ok) {
      return res.status(yocoRes.status).json({ error: data.displayMessage || "Charge failed." });
    }

    // TODO: persist the order (data.id, amountInCents, line items) to your
    // own database here before responding.
    return res.json({ success: true, chargeId: data.id });
  } catch (err) {
    return res.status(502).json({ error: "Could not reach Yoco.", detail: err.message });
  }
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Savannah order server running on :${PORT}`));
