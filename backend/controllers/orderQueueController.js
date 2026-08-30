const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");

const ordersFilePath = path.join(__dirname, "../data/orders.json");

function ensureOrdersFile() {
    const dir = path.dirname(ordersFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (!fs.existsSync(ordersFilePath)) fs.writeFileSync(ordersFilePath, JSON.stringify({ orders: [] }, null, 2));
}

function readOrders() {
    try {
        ensureOrdersFile();
        const parsed = JSON.parse(fs.readFileSync(ordersFilePath, "utf8") || '{"orders":[]}');
        return Array.isArray(parsed) ? parsed : (Array.isArray(parsed.orders) ? parsed.orders : []);
    } catch (error) {
        console.error("Error reading orders:", error);
        return [];
    }
}

function writeOrders(orders) {
    ensureOrdersFile();
    const tmp = ordersFilePath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify({ orders }, null, 2));
    fs.renameSync(tmp, ordersFilePath);
}

function cleanOrder(input) {
    const token = Number(input.token);
    const cost = Number(input.cost);
    if (!Number.isInteger(token) || token < 1) throw new Error("Invalid token.");
    if (!Number.isFinite(cost) || cost < 0) throw new Error("Invalid cost.");

    return {
        id: String(input.id || `${input.orderDate || new Date().toISOString().slice(0,10)}-${token}`),
        token,
        studentName: String(input.studentName || "Student").trim() || "Student",
        usn: String(input.usn || "").trim(),
        email: String(input.email || "").trim(),
        documentName: String(input.documentName || "document.pdf").trim() || "document.pdf",
        documentData: typeof input.documentData === "string" ? input.documentData : "",
        printType: String(input.printType || "bw").trim().toLowerCase(),
        colorPages: (() => {
            const raw = input.colorPages;
            if (Array.isArray(raw)) return raw.map(Number).filter(Number.isInteger);
            try { const parsed = JSON.parse(String(raw || "[]")); return Array.isArray(parsed) ? parsed.map(Number).filter(Number.isInteger) : []; } catch (_) { return []; }
        })(),
        pageStart: Number(input.pageStart) || 1,
        pageEnd: Number(input.pageEnd) || Number(input.pageStart) || 1,
        copies: Math.max(1, Number(input.copies) || 1),
        binding: input.binding === true || String(input.binding).toLowerCase() === "true",
        instructions: String(input.instructions || "").trim(),
        cost,
        status: ["WAITING", "PRINTING", "COMPLETED", "CANCELLED"].includes(input.status) ? input.status : "WAITING",
        collectionStatus: input.collectionStatus === "COLLECTED" ? "COLLECTED" : "NOT_COLLECTED",
        orderDate: String(input.orderDate || new Date().toISOString().slice(0, 10)),
        createdAt: Number(input.createdAt) || Date.now(),
        printingStartedAt: input.printingStartedAt ? Number(input.printingStartedAt) : null,
        completedAt: input.completedAt ? Number(input.completedAt) : null,
        collectedAt: input.collectedAt ? Number(input.collectedAt) : null,
        cancelledAt: input.cancelledAt ? Number(input.cancelledAt) : null,
        cancelledBy: String(input.cancelledBy || "")
    };
}

function todayOrders(date) {
    return readOrders()
        .filter(order => order.orderDate === date)
        .sort((a, b) => Number(a.token) - Number(b.token) || Number(a.createdAt) - Number(b.createdAt));
}

exports.serveDocument = (req, res) => {
    const filename = path.basename(String(req.params.filename || ""));
    const filePath = path.join(__dirname, "../data/uploads", filename);
    if (!fs.existsSync(filePath)) return res.status(404).send("Document not found.");
    res.type("application/pdf");
    res.sendFile(filePath);
};

exports.listOrders = (req, res) => {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const usn = String(req.query.usn || "").trim();
    const history = String(req.query.history || "").toLowerCase() === "all";

    let orders = readOrders();

    // Student history is intentionally persistent: do not expire or delete
    // completed/collected orders. Filter by USN when requested.
    if (usn) {
        orders = orders.filter(order => String(order.usn || "").trim().toLowerCase() === usn.toLowerCase());
    } else if (!history) {
        orders = orders.filter(order => order.orderDate === date);
    }

    orders.sort((a, b) =>
        Number(b.createdAt) - Number(a.createdAt) ||
        Number(b.token) - Number(a.token)
    );

    res.json({
        success: true,
        orders,
        history: Boolean(usn || history)
    });
};

exports.createOrder = (req, res) => {
    try {
        const input = req.body || {};
        // The server is the single source of truth for token assignment.
        // A student's token/id from a stale browser cache must never cause a duplicate-order error.
        const requestedDate = String(input.orderDate || new Date().toISOString().slice(0, 10));
        const orders = readOrders();
        const dayOrders = orders.filter(existing => existing.orderDate === requestedDate);
        const maxToken = dayOrders.reduce((max, item) => Math.max(max, Number(item.token) || 0), 0);

        const uploadedFile = req.file;
        if (!uploadedFile) throw new Error("Please upload a PDF document.");

        const order = cleanOrder({
            ...input,
            id: String(input.id || `${requestedDate}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`),
            token: maxToken + 1,
            documentName: uploadedFile.originalname || input.documentName || "document.pdf",
            documentData: `/api/queue/files/${encodeURIComponent(path.basename(uploadedFile.filename))}`,
            documentSize: uploadedFile.size,
            orderDate: requestedDate,
            status: "WAITING",
            collectionStatus: "NOT_COLLECTED",
            printingStartedAt: null,
            completedAt: null,
            collectedAt: null
        });

        // A unique server id is generated above. Multiple orders from the same student are allowed.
        order.token = maxToken + 1;
        orders.push(order);
        writeOrders(orders);
        res.status(201).json({ success: true, message: `Order confirmed. Token #${order.token}`, order });
    } catch (error) {
        console.error("Create order error:", error);
        res.status(400).json({ success: false, message: error.message || "Unable to create order." });
    }
};

exports.updateOrder = (req, res) => {
    try {
        const id = String(req.params.id);
        const orders = readOrders();
        const index = orders.findIndex(order => String(order.id) === id);
        if (index < 0) return res.status(404).json({ success: false, message: "Order not found." });

        const order = orders[index];
        const requestedStatus = req.body.status;
        const requestedCollection = req.body.collectionStatus;

        if (requestedStatus && !["WAITING", "PRINTING", "COMPLETED", "CANCELLED"].includes(requestedStatus)) {
            return res.status(400).json({ success: false, message: "Invalid order status." });
        }

        if (requestedStatus === "PRINTING") {
            const active = orders.find(item =>
                item.orderDate === order.orderDate &&
                item.status === "PRINTING" &&
                String(item.id) !== id
            );
            if (active) return res.status(409).json({ success: false, message: `Token #${active.token} is already printing.` });
            if (order.status !== "WAITING") return res.status(400).json({ success: false, message: "Only WAITING orders can start printing." });
            order.printingStartedAt = Date.now();
        }

        if (requestedStatus === "COMPLETED") {
            if (order.status !== "PRINTING") return res.status(400).json({ success: false, message: "Only PRINTING orders can be completed." });
            order.completedAt = Date.now();
            order.status = "COMPLETED";
        } else if (requestedStatus) {
            order.status = requestedStatus;
        }

        if (requestedCollection) {
            if (!["NOT_COLLECTED", "COLLECTED"].includes(requestedCollection)) {
                return res.status(400).json({ success: false, message: "Invalid collection status." });
            }
            if (requestedCollection === "COLLECTED" && order.status !== "COMPLETED") {
                return res.status(400).json({ success: false, message: "Only completed orders can be collected." });
            }
            order.collectionStatus = requestedCollection;
            order.collectedAt = requestedCollection === "COLLECTED" ? Date.now() : null;
        }

        orders[index] = order;
        writeOrders(orders);
        res.json({ success: true, order });
    } catch (error) {
        console.error("Update order error:", error);
        res.status(500).json({ success: false, message: "Unable to update order." });
    }
};

exports.deleteOrder = (req, res) => {
    try {
        const id = String(req.params.id);
        const orders = readOrders();
        const index = orders.findIndex(order => String(order.id) === id);
        if (index < 0) return res.status(404).json({ success: false, message: "Order not found." });

        const order = orders[index];
        if (order.status !== "WAITING") {
            return res.status(409).json({
                success: false,
                message: "Only WAITING orders can be cancelled. Printing or completed orders cannot be changed by the student."
            });
        }

        order.status = "CANCELLED";
        order.cancelledAt = Date.now();
        order.cancelledBy = "student";
        orders[index] = order;
        writeOrders(orders);
        res.json({ success: true, message: `Token #${order.token} cancelled.`, order });
    } catch (error) {
        console.error("Delete/cancel order error:", error);
        res.status(500).json({ success: false, message: "Unable to cancel order." });
    }
};

exports.sendReminder = async (req, res) => {
    try {
        const id = String(req.params.id);
        const order = readOrders().find(item => String(item.id) === id);
        if (!order) return res.status(404).json({ success: false, message: "Order not found." });
        if (!order.email) return res.status(400).json({ success: false, message: "Student email is missing." });
        if (order.status !== "COMPLETED" || order.collectionStatus === "COLLECTED") {
            return res.status(400).json({ success: false, message: "Reminder is only available for completed, uncollected orders." });
        }

        const emailUser = String(process.env.EMAIL_USER || "").trim();
        const emailPass = String(process.env.EMAIL_PASSWORD || "").trim();
        if (!emailUser || !emailPass) {
            return res.status(503).json({ success: false, message: "Email service is not configured on the backend." });
        }

        const transporter = nodemailer.createTransport({
            host: "smtp.gmail.com", port: 465, secure: true,
            auth: { user: emailUser, pass: emailPass }
        });

        await transporter.sendMail({
            from: emailUser,
            to: order.email,
            subject: `Smart Xerox - Token #${order.token} ready for collection`,
            text: `Your Xerox for Token #${order.token} is ready for collection. Please collect it soon.`
        });

        res.json({ success: true, message: "Reminder email sent successfully." });
    } catch (error) {
        console.error("Reminder email error:", error);
        res.status(500).json({ success: false, message: "Unable to send reminder email." });
    }
};


/* ============================================================
   STUDENT <-> OWNER MESSAGES
============================================================ */

const messagesFilePath = path.join(__dirname, "../data/messages.json");

function readMessages() {
    try {
        if (!fs.existsSync(messagesFilePath)) fs.writeFileSync(messagesFilePath, JSON.stringify({ messages: [] }, null, 2));
        const parsed = JSON.parse(fs.readFileSync(messagesFilePath, "utf8") || '{"messages":[]}');
        return Array.isArray(parsed) ? parsed : (Array.isArray(parsed.messages) ? parsed.messages : []);
    } catch (error) {
        console.error("Error reading messages:", error);
        return [];
    }
}

function writeMessages(messages) {
    const dir = path.dirname(messagesFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    const tmp = messagesFilePath + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify({ messages }, null, 2));
    fs.renameSync(tmp, messagesFilePath);
}

exports.listMessages = (req, res) => {
    const role = String(req.query.role || "").toLowerCase();
    const usn = String(req.query.usn || "").trim();
    let messages = readMessages();

    if (role === "student" && usn) {
        messages = messages.filter(m => m.usn === usn);
    }
    messages.sort((a, b) => Number(a.createdAt) - Number(b.createdAt));
    res.json({ success: true, messages });
};

exports.markMessagesRead = (req, res) => {
    try {
        const role = String(req.body?.role || "").toLowerCase();
        const usn = String(req.body?.usn || "").trim();
        if (!["owner", "student"].includes(role)) {
            return res.status(400).json({ success:false, message:"Invalid reader role." });
        }
        const messages = readMessages();
        let changed = 0;
        messages.forEach(m => {
            if (role === "owner" && m.fromRole === "student") {
                m.readByOwner = true; changed++;
            } else if (role === "student" && usn && m.usn === usn && m.fromRole === "owner") {
                m.readByStudent = true; changed++;
            }
        });
        writeMessages(messages);
        res.json({success:true, changed});
    } catch (error) {
        console.error("Mark messages read error:", error);
        res.status(500).json({success:false,message:"Unable to mark messages as read."});
    }
};

exports.createMessage = (req, res) => {
    try {
        const body = req.body || {};
        const role = String(body.fromRole || "").toLowerCase();
        const text = String(body.text || "").trim();
        const usn = String(body.usn || "").trim();
        if (!["student", "owner"].includes(role)) return res.status(400).json({ success: false, message: "Invalid sender." });
        if (!text) return res.status(400).json({ success: false, message: "Message cannot be empty." });
        if (text.length > 1000) return res.status(400).json({ success: false, message: "Message is too long." });
        if (role === "student" && !usn) return res.status(400).json({ success: false, message: "Student USN is required." });

        const message = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
            fromRole: role,
            usn,
            email: String(body.email || "").trim(),
            studentName: String(body.studentName || "").trim(),
            token: Number.isInteger(Number(body.token)) ? Number(body.token) : null,
            orderId: String(body.orderId || ""),
            text,
            createdAt: Date.now(),
            readByOwner: role === "owner",
            readByStudent: role === "student"
        };

        const messages = readMessages();
        messages.push(message);
        writeMessages(messages);
        res.status(201).json({ success: true, message: "Message sent.", data: message });
    } catch (error) {
        console.error("Create message error:", error);
        res.status(500).json({ success: false, message: "Unable to save message." });
    }
};
