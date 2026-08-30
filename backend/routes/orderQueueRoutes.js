const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const {
    listOrders,
    createOrder,
    updateOrder,
    deleteOrder,
    sendReminder,
    listMessages,
    createMessage,
    markMessagesRead,
    serveDocument
} = require("../controllers/orderQueueController");

const router = express.Router();

const uploadDir = path.join(__dirname, "../data/uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
        const safe = String(file.originalname || "document.pdf")
            .replace(/[^a-zA-Z0-9._-]/g, "_");
        cb(null, `${Date.now()}-${Math.random().toString(36).slice(2,10)}-${safe}`);
    }
});
const upload = multer({
    storage,
    limits: { fileSize: 200 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        if (file.mimetype !== "application/pdf") return cb(new Error("Only PDF files are allowed."));
        cb(null, true);
    }
});

router.get("/", listOrders);
router.get("/health", (_req, res) => res.json({success:true, service:"smart-xerox-queue", queueRoute:"/api/queue"}));
// IMPORTANT: fixed routes must come before /:id so "messages" is not treated as an order id.
router.get("/messages", listMessages);
router.post("/messages", createMessage);
router.patch("/messages/read", markMessagesRead);

router.get("/files/:filename", serveDocument);
router.post("/", upload.single("document"), createOrder);
router.patch("/:id", updateOrder);
router.delete("/:id", deleteOrder);
router.post("/:id/reminder", sendReminder);

module.exports = router;
