require("dotenv").config();
const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const cors = require("cors");
const nodemailer = require("nodemailer");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const TOKEN_SECRET = process.env.TOKEN_SECRET || crypto.randomBytes(32).toString("hex");

const DATA_DIR = path.join(__dirname, "data");
const DATA_FILE = path.join(DATA_DIR, "inquiries.json");

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, "[]", "utf8");

// Security middleware
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com"],
        scriptSrc: ["'self'", "https://www.gstatic.com", "https://www.googletagmanager.com"],
        connectSrc: [
          "'self'",
          "https://*.google-analytics.com",
          "https://*.analytics.google.com",
          "https://firebaseinstallations.googleapis.com"
        ],
        imgSrc: ["'self'", "data:", "https://*.google-analytics.com"]
      }
    }
  })
);

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGIN || `http://localhost:${PORT}`,
    methods: ["GET", "POST"]
  })
);

app.use(express.json({ limit: "16kb" }));
app.use(express.static(__dirname));

const inquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please try again later." }
});

// Helpers
function readInquiries() {
  return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
}

function writeInquiries(items) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function signToken(id, action) {
  return crypto
    .createHmac("sha256", TOKEN_SECRET)
    .update(`${id}:${action}`)
    .digest("hex");
}

function verifyToken(id, action, token) {
  const expected = signToken(id, action);
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(String(token || ""), "hex");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });
}

// POST /api/inquiries — receives demo/inquiry, stores as pending, emails ADMIN_EMAIL with Accept button
app.post("/api/inquiries", inquiryLimiter, async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();
    const company = String(req.body.company || "").trim();
    const message = String(req.body.message || "").trim();
    const allowedTypes = ["demo", "enquiry", "contact", "expert"];
    const type = allowedTypes.includes(req.body.type) ? req.body.type : "demo";

    if (!name || name.length > 120) {
      return res.status(400).json({ error: "Please provide a valid name." });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }
    if (!company || company.length > 160) {
      return res.status(400).json({ error: "Please provide a valid company or institution name." });
    }
    if (!ADMIN_EMAIL) {
      return res.status(500).json({ error: "Server ADMIN_EMAIL is not configured." });
    }

    const id = crypto.randomUUID();
    const inquiry = {
      id,
      type,
      name,
      email,
      company,
      message,
      status: "pending",
      createdAt: new Date().toISOString()
    };

    const items = readInquiries();
    items.push(inquiry);
    writeInquiries(items);

    const acceptToken = signToken(id, "accept");
    const rejectToken = signToken(id, "reject");
    const acceptUrl = `${BASE_URL}/api/inquiries/accept?id=${encodeURIComponent(id)}&token=${acceptToken}`;
    const rejectUrl = `${BASE_URL}/api/inquiries/reject?id=${encodeURIComponent(id)}&token=${rejectToken}`;

    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: ADMIN_EMAIL,
      subject: `[GG Empire / GG Educore] New ${type.toUpperCase()} Request from ${name}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#4f46e5;margin-top:0;">New ${escapeHtml(type.toUpperCase())} Request</h2>
          <p><strong>Name:</strong> ${escapeHtml(name)}</p>
          <p><strong>Email:</strong> ${escapeHtml(email)}</p>
          <p><strong>Company / Institution:</strong> ${escapeHtml(company)}</p>
          ${message ? `<p><strong>Message:</strong> ${escapeHtml(message)}</p>` : ""}
          <p style="color:#64748b;font-size:13px;">The user will ONLY receive access/confirmation after you click Accept below.</p>
          <div style="margin-top:24px;">
            <a href="${acceptUrl}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;margin-right:12px;">
              ✓ Accept Request
            </a>
            <a href="${rejectUrl}" style="display:inline-block;padding:12px 20px;background:#ef4444;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:bold;">
              ✕ Decline
            </a>
          </div>
        </div>
      `
    });

    res.status(201).json({
      ok: true,
      message: "Request submitted! You will receive confirmation once approved by our team."
    });
  } catch (err) {
    console.error("Inquiry error:", err);
    res.status(500).json({ error: "Failed to submit request. Please check server SMTP configuration." });
  }
});

// GET /api/inquiries/accept — Admin clicks Accept button in email; only then does user get confirmation email
app.get("/api/inquiries/accept", async (req, res) => {
  const { id, token } = req.query;
  if (!id || !token || !verifyToken(id, "accept", token)) {
    return res.status(403).send("<h2>Invalid or tampered approval link.</h2>");
  }

  const items = readInquiries();
  const inquiry = items.find((i) => i.id === id);
  if (!inquiry) {
    return res.status(404).send("<h2>Request not found.</h2>");
  }
  if (inquiry.status !== "pending") {
    return res.send(`<h2>This request was already ${escapeHtml(inquiry.status)}.</h2>`);
  }

  inquiry.status = "accepted";
  inquiry.acceptedAt = new Date().toISOString();
  writeInquiries(items);

  try {
    const transporter = createTransporter();
    await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: inquiry.email,
      subject: "Approved: Your GG Empire & GG Educore Access",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
          <h2 style="color:#4f46e5;">Welcome to GG Empire &amp; GG Educore</h2>
          <p>Hi ${escapeHtml(inquiry.name)},</p>
          <p>Your ${escapeHtml(inquiry.type)} request for <strong>${escapeHtml(inquiry.company)}</strong> has been <strong>approved</strong> by our team.</p>
          <p>Your 60-day Starter Plan &amp; GG Educore onboarding details will be shared with you shortly.</p>
          <p style="color:#64748b;font-size:13px;">— GG Empire Technology and Intelligence Pvt Ltd</p>
        </div>
      `
    });
  } catch (err) {
    console.error("Failed to send user approval email:", err);
  }

  res.send(`
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;text-align:center;">
      <h2 style="color:#16a34a;">✓ Request Accepted</h2>
      <p><strong>${escapeHtml(inquiry.name)}</strong> (${escapeHtml(inquiry.email)}) has been notified and granted access.</p>
    </div>
  `);
});

// GET /api/inquiries/reject — Admin clicks Decline button in email
app.get("/api/inquiries/reject", (req, res) => {
  const { id, token } = req.query;
  if (!id || !token || !verifyToken(id, "reject", token)) {
    return res.status(403).send("<h2>Invalid or tampered link.</h2>");
  }

  const items = readInquiries();
  const inquiry = items.find((i) => i.id === id);
  if (!inquiry) {
    return res.status(404).send("<h2>Request not found.</h2>");
  }
  if (inquiry.status !== "pending") {
    return res.send(`<h2>This request was already ${escapeHtml(inquiry.status)}.</h2>`);
  }

  inquiry.status = "rejected";
  inquiry.rejectedAt = new Date().toISOString();
  writeInquiries(items);

  res.send(`
    <div style="font-family:Arial,sans-serif;max-width:520px;margin:60px auto;text-align:center;">
      <h2 style="color:#dc2626;">✕ Request Declined</h2>
      <p>The request from <strong>${escapeHtml(inquiry.name)}</strong> has been declined. No confirmation email was sent to them.</p>
    </div>
  `);
});

app.listen(PORT, () => {
  console.log(`GG Empire & GG Educore server running on ${BASE_URL}`);
});
