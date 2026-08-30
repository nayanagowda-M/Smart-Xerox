/* Smart Xerox shared queue data layer.
   Both student and owner pages use the same backend order source.
   localStorage is retained as a cache/fallback for the existing project. */
(function () {
    const API = "http://127.0.0.1:5000/api/queue";
    const CACHE_KEY = "queue";
    const DATE_KEY = "smartXeroxQueueDate";

    function localDateKey(date = new Date()) {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");
        return `${y}-${m}-${d}`;
    }

    function safeArray(value) {
        return Array.isArray(value) ? value : [];
    }

    function normalizeOrder(raw, fallbackToken) {
        const token = Number(raw && raw.token);
        const cost = Number(raw && raw.cost);
        const status = ["WAITING", "PRINTING", "COMPLETED", "CANCELLED"].includes(raw && raw.status)
            ? raw.status
            : (raw && raw.status === "Waiting" ? "WAITING" : "WAITING");

        return {
            id: String((raw && raw.id) || `${raw && raw.orderDate || localDateKey()}-${Number.isInteger(token) ? token : fallbackToken}`),
            token: Number.isInteger(token) && token > 0 ? token : fallbackToken,
            studentName: String((raw && raw.studentName) || "Student"),
            usn: String((raw && raw.usn) || ""),
            email: String((raw && raw.email) || ""),
            documentName: String((raw && raw.documentName) || "document.pdf"),
            documentData: (() => {
                const value = typeof (raw && raw.documentData) === "string" ? raw.documentData : "";
                return value.startsWith("/") ? (API.replace(/\/api\/queue$/, "") + value) : value;
            })(),
            printType: String((raw && raw.printType) || "bw"),
            colorPages: Array.isArray(raw && raw.colorPages) ? raw.colorPages.map(Number).filter(Number.isInteger) : [],
            pageStart: Number((raw && raw.pageStart) || 1),
            pageEnd: Number((raw && raw.pageEnd) || 1),
            copies: Math.max(1, Number((raw && raw.copies) || 1)),
            binding: Boolean(raw && raw.binding),
            instructions: String((raw && raw.instructions) || ""),
            cost: Number.isFinite(cost) && cost >= 0 ? cost : 0,
            status,
            collectionStatus: raw && raw.collectionStatus === "COLLECTED" ? "COLLECTED" : "NOT_COLLECTED",
            orderDate: String((raw && raw.orderDate) || localDateKey()),
            createdAt: Number((raw && raw.createdAt) || Date.now()),
            printingStartedAt: raw && raw.printingStartedAt ? Number(raw.printingStartedAt) : null,
            completedAt: raw && raw.completedAt ? Number(raw.completedAt) : null,
            collectedAt: raw && raw.collectedAt ? Number(raw.collectedAt) : null
        };
    }

    function getCachedOrders() {
        try {
            const parsed = JSON.parse(localStorage.getItem(CACHE_KEY) || "[]");
            return safeArray(parsed).map((o, i) => normalizeOrder(o, i + 1));
        } catch (e) {
            console.warn("Invalid queue cache; resetting it.", e);
            localStorage.removeItem(CACHE_KEY);
            return [];
        }
    }

    function saveCachedOrders(orders) {
        localStorage.setItem(CACHE_KEY, JSON.stringify(orders.map((o, i) => normalizeOrder(o, i + 1))));
        localStorage.setItem(DATE_KEY, localDateKey());
    }

    async function request(path = "", options) {
        const response = await fetch(API + path, options);
        const text = await response.text();
        let data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (_) {}
        if (!response.ok) {
            const error = new Error(data.message || `Queue request failed (${response.status}).`);
            error.status = response.status;
            throw error;
        }
        return data;
    }

    async function getOrders(date = localDateKey()) {
        try {
            const data = await request(`?date=${encodeURIComponent(date)}`);
            const orders = safeArray(data.orders).map((o, i) => normalizeOrder(o, i + 1));
            saveCachedOrders(orders);
            return orders;
        } catch (error) {
            console.warn("Backend queue unavailable; using local cache.", error);
            if (error.status === 404) {
                console.warn("The running backend does not expose /api/queue. Restart the Smart Xerox backend from the updated project.");
            }
            return getCachedOrders().filter(o => o.orderDate === date);
        }
    }

    async function getStudentOrders(usn) {
        const studentUsn = String(usn || "").trim();
        if (!studentUsn) return [];
        try {
            const data = await request(`?usn=${encodeURIComponent(studentUsn)}&history=all`);
            const orders = safeArray(data.orders).map((o, i) => normalizeOrder(o, i + 1));
            // Keep the persistent history in the local cache too. Never remove
            // older student orders merely because they are no longer "today".
            const existing = getCachedOrders().filter(o => String(o.usn || "").trim().toLowerCase() !== studentUsn.toLowerCase());
            saveCachedOrders(existing.concat(orders));
            return orders;
        } catch (error) {
            console.warn("Student order history unavailable; using local cache.", error);
            return getCachedOrders().filter(o => String(o.usn || "").trim().toLowerCase() === studentUsn.toLowerCase());
        }
    }

    async function createOrder(order) {
        // PDF is uploaded separately as multipart/form-data so large PDFs are not
        // embedded inside a JSON request (which caused the previous 413 failures).
        const data = await request("", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(normalizeOrder(order, 1))
        });
        const created = normalizeOrder(data.order, 1);
        const current = getCachedOrders().filter(o => o.id !== created.id);
        current.push(created);
        current.sort((a, b) => a.token - b.token);
        saveCachedOrders(current);
        return created;
    }

    async function createOrderWithFile(order, file) {
        const form = new FormData();
        Object.entries(order).forEach(([key, value]) => {
            if (key === "documentData" || key === "token") return;
            if (Array.isArray(value)) form.append(key, JSON.stringify(value));
            else if (value !== null && value !== undefined) form.append(key, String(value));
        });
        form.append("document", file, file.name);

        const response = await fetch(API, { method: "POST", body: form });
        const text = await response.text();
        let data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (_) {}
        if (!response.ok) {
            const error = new Error(data.message || `Order request failed (${response.status}).`);
            error.status = response.status;
            throw error;
        }
        const created = normalizeOrder(data.order, 1);
        const current = getCachedOrders().filter(o => o.id !== created.id);
        current.push(created);
        current.sort((a, b) => a.token - b.token);
        saveCachedOrders(current);
        return created;
    }

    async function updateOrder(id, patch) {
        const data = await request(`/${encodeURIComponent(id)}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(patch)
        });
        const updated = normalizeOrder(data.order, 1);
        const current = getCachedOrders().map(o => o.id === updated.id ? updated : o);
        saveCachedOrders(current);
        return updated;
    }

    async function deleteOrder(id) {
        const data = await request(`/${encodeURIComponent(id)}`, { method: "DELETE" });
        const cancelled = data.order ? normalizeOrder(data.order, 1) : null;
        const remaining = getCachedOrders().filter(o => String(o.id) !== String(id));
        if (cancelled) remaining.push(cancelled);
        remaining.sort((a, b) => a.token - b.token);
        saveCachedOrders(remaining);
        broadcast();
        return cancelled || data.order;
    }

    function getTodayToken(orders) {
        return safeArray(orders).reduce((max, o) => Math.max(max, Number(o.token) || 0), 0) + 1;
    }

    function broadcast() {
        window.dispatchEvent(new CustomEvent("smart-xerox-queue-updated"));
        try { localStorage.setItem("smartXeroxQueuePulse", String(Date.now())); } catch (_) {}
    }

    async function getMessages(usn = "") {
        const query = usn ? `?role=student&usn=${encodeURIComponent(usn)}` : "?role=owner";
        const data = await request(`/messages${query}`);
        return safeArray(data.messages);
    }

    async function sendMessage(message) {
        const data = await request("/messages", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(message)
        });
        return data.data;
    }

    async function markMessagesRead(role, usn = "") {
        const data = await request("/messages/read", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ role, usn })
        });
        return data;
    }

    window.SmartXeroxQueue = {
        API, localDateKey, normalizeOrder, getCachedOrders, getOrders,
        createOrder, createOrderWithFile, updateOrder, deleteOrder, getTodayToken, broadcast, saveCachedOrders, getMessages, sendMessage, markMessagesRead, getStudentOrders
    };

    window.addEventListener("storage", function (event) {
        if (event.key === "smartXeroxQueuePulse" || event.key === CACHE_KEY) {
            window.dispatchEvent(new CustomEvent("smart-xerox-queue-updated"));
        }
    });
})();
