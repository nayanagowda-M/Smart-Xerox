const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

/* ============================================================
   MIDDLEWARE
============================================================ */

app.use(cors());
app.use(express.json({ limit: "10mb" }));
// Uploaded PDFs are currently transported as base64 JSON by the existing
// student flow. Keep the limit high enough for normal college documents.
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

/* ============================================================
   IMPORT ROUTES
============================================================ */

const orderRoutes = require("./routes/orderRoutes");
const ownerRoutes = require("./routes/ownerRoutes");
const orderQueueRoutes = require("./routes/orderQueueRoutes");

/* ============================================================
   STUDENT ROUTES
   /api/order/forgot
   /api/order/verify-otp
   /api/order/reset-password
   /api/order/register
   /api/order/login
============================================================ */

app.use("/api/order", orderRoutes);

/* ============================================================
   OWNER ROUTES
   /api/owner/forgot
   /api/owner/verify-otp
   /api/owner/reset-password
   etc.
============================================================ */

app.use("/api/owner", ownerRoutes);
app.use("/api/queue", orderQueueRoutes);

/* ============================================================
   PAYLOAD ERROR HANDLING
============================================================ */

app.use((error, req, res, next) => {
    if (error && (error.type === "entity.too.large" || error.status === 413)) {
        return res.status(413).json({
            success: false,
            message: "The uploaded PDF is too large. Please use a PDF smaller than 200 MB."
        });
    }
    if (error && error.code === "LIMIT_FILE_SIZE") {
        return res.status(413).json({
            success: false,
            message: "The uploaded PDF is too large. Please use a PDF smaller than 200 MB."
        });
    }
    if (error) {
        console.error("API error:", error);
        return res.status(400).json({ success:false, message:error.message || "Request failed." });
    }
    next(error);
});

/* ============================================================
   DEFAULT ROUTE
============================================================ */

app.get("/", (req, res) => {
    res.send("Smart Xerox Backend Server Working");
});

/* ============================================================
   EMAIL CONFIGURATION CHECK
============================================================ */

const emailUser =
    process.env.EMAIL_USER || "";

const emailPass =
    process.env.EMAIL_PASSWORD || "";

const emailConfigured =
    emailUser !== "" &&
    emailPass !== "";

/* ============================================================
   SERVER PORT
============================================================ */

const PORT =
    process.env.PORT || 5000;

/* ============================================================
   START SERVER
============================================================ */

app.listen(PORT, () => {

    console.log("----------------------------------------");
    console.log("Smart Xerox Backend Started");
    console.log("----------------------------------------");

    console.log(
        `Server running on port ${PORT}`
    );

    console.log(
        "Student routes loaded: /api/order"
    );

    console.log(
        "Owner routes loaded: /api/owner"
    );

    console.log(
        "EMAIL_USER exists:",
        !!process.env.EMAIL_USER
    );

    console.log(
        "EMAIL_PASSWORD exists:",
        !!process.env.EMAIL_PASSWORD
    );

    if (emailConfigured) {

        console.log(
            `Email sending is configured for: ${emailUser}`
        );

    } else {

        console.log(
            "WARNING: Email sending is NOT configured."
        );

    }

    console.log("----------------------------------------");
});