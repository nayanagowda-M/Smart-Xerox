console.log("Student dashboard loaded.");
const STUDENT_API = "http://127.0.0.1:5000";

function studentSession() {
    try { return JSON.parse(localStorage.getItem("studentSession") || "null"); } catch (_) { return null; }
}
function esc(v) {
    const d = document.createElement("div"); d.textContent = String(v ?? ""); return d.innerHTML;
}
function fmt(ts) {
    return ts ? new Date(Number(ts)).toLocaleString() : "—";
}
async function refreshStudentDashboard() {
    const session = studentSession();
    if (!session?.usn) {
        location.href = "login.html";
        return;
    }
    try {
        // Student history is permanent and is keyed to the logged-in USN.
        // This intentionally includes yesterday/last-week/older orders.
        const orders = (await SmartXeroxQueue.getStudentOrders(session.usn))
            .filter(o => o.usn === session.usn)
            .sort((a,b) => Number(b.createdAt) - Number(a.createdAt));
        document.getElementById("studentOrderCount").textContent = orders.length;
        const active = orders.find(o => o.status === "PRINTING") || orders.find(o => o.status === "WAITING") || orders[0];
        document.getElementById("studentActiveToken").textContent = active ? `#${active.token}` : "—";
        document.getElementById("studentActiveStatus").textContent = active ? active.status : "No active order";
        const allToday = await SmartXeroxQueue.getOrders();
        const before = active && active.status === "WAITING"
            ? allToday.filter(o => o.token < active.token && !["COMPLETED","CANCELLED"].includes(o.status)).length : 0;
        document.getElementById("studentPeopleBefore").textContent = before;
        document.getElementById("studentWaitText").textContent =
            active?.status === "PRINTING" ? "Your Xerox is being printed." :
            active?.status === "COMPLETED" ? "Ready for collection." :
            active ? "Orders ahead of you" : "—";

        const body = document.getElementById("studentOrdersBody");
        body.innerHTML = orders.length ? orders.map(o => `<tr>
            <td><strong>#${o.token}</strong></td><td>${esc(o.documentName)}</td>
            <td>₹${Number(o.cost).toFixed(2)}</td><td><span class="status-badge status-${o.status.toLowerCase()}">${o.status}</span></td>
            <td>${esc(o.collectionStatus)}</td><td>${fmt(o.createdAt)}</td>
            <td>${o.status === "WAITING" ? `<button type="button" class="student-danger-btn" onclick="cancelStudentOrder('${esc(o.id)}', ${Number(o.token)})">Cancel</button>` : "—"}</td></tr>`).join("") : '<tr><td colspan="7">No orders today. Create your first Xerox order.</td></tr>';

        // Dedicated student-only collection reminder section.
        // Only this student's COMPLETED + NOT_COLLECTED orders are shown.
        const uncollected = orders.filter(o => o.status === "COMPLETED" && o.collectionStatus !== "COLLECTED");
        const uncollectedCount = document.getElementById("studentUncollectedCount");
        const uncollectedBox = document.getElementById("studentUncollectedList");
        if (uncollectedCount) uncollectedCount.textContent = uncollected.length;
        if (uncollectedBox) {
            uncollectedBox.innerHTML = uncollected.length ? uncollected.map(o => `
                <article class="student-uncollected-item">
                    <div class="collection-token">#${o.token}</div>
                    <div class="collection-order-info">
                        <strong>Token #${o.token} — ${esc(o.documentName)}</strong>
                        <span>Completed: ${fmt(o.completedAt)}</span>
                        <span>Collection: <b>NOT_COLLECTED</b></span>
                    </div>
                    <div class="collection-reminder-text">Please collect your Xerox within 1–2 days.</div>
                </article>
            `).join("") : '<div class="empty-message">You have no completed Xerox waiting for collection.</div>';
        }

        // Show the complete conversation: both the student's own messages
        // and messages received from the shop. Sent messages must never vanish
        // just because they were sent by the current student.
        const messages = await SmartXeroxQueue.getMessages(session.usn);
        const incoming = messages.filter(m => m.fromRole === "owner");
        const unread = incoming.filter(m => !m.readByStudent).length;
        document.getElementById("studentMessageCount").textContent = messages.length;
        const badge = document.getElementById("studentUnreadBadge");
        if (badge) { badge.textContent = unread; badge.hidden = unread === 0; }
        const box = document.getElementById("studentMessages");
        box.innerHTML = messages.length ? messages.slice().reverse().map(m => {
            const mine = m.fromRole === "student";
            const sender = mine ? "You" : "Shop";
            const unreadClass = !mine && !m.readByStudent ? "message-unread" : "";
            return `<article class="message-item ${mine ? "message-from-student" : "message-from-owner"} ${unreadClass}">
                <div class="message-head">
                    <div><strong>${sender}</strong><span class="message-meta">${fmt(m.createdAt)}</span></div>
                    ${!mine && !m.readByStudent ? '<span class="message-new-label">NEW</span>' : ''}
                </div>
                <p>${esc(m.text)}</p>
                ${m.token ? `<small class="message-token">Token #${m.token}</small>` : ""}
                ${!mine ? `<div class="message-actions"><button type="button" class="message-reply-btn student-reply-btn" onclick="replyToOwnerMessage('${esc(m.text).replace(/'/g, "\\'")}')">Reply to Shop</button></div>` : ""}
            </article>`;
        }).join("") : `<p class="empty-message">No messages yet. Send a message to the Xerox shop below.</p>`;
    } catch (e) {
        console.error("Student dashboard refresh error:", e);
    }
}
async function cancelStudentOrder(id, token) {
    if (!confirm(`Cancel Token #${token}? You can only cancel an order while it is WAITING.`)) return;
    try {
        await SmartXeroxQueue.deleteOrder(id);
        await refreshStudentDashboard();
        alert(`Token #${token} has been cancelled.`);
    } catch (e) {
        alert(e.message || "Unable to cancel the order.");
    }
}

async function markStudentMessagesRead() {
    const session = studentSession();
    if (!session?.usn) return;
    try {
        await SmartXeroxQueue.markMessagesRead("student", session.usn);
        await refreshStudentDashboard();
    } catch (e) {
        console.error("Unable to mark student messages read:", e);
    }
}

async function sendStudentMessage() {
    const session = studentSession();
    const text = document.getElementById("studentMessageText").value.trim();
    if (!session?.usn) return;
    if (!text) { alert("Please enter a message."); return; }
    const token = Number(localStorage.getItem("studentLastToken"));
    const orderId = localStorage.getItem("studentLastOrderId") || "";
    try {
        await SmartXeroxQueue.sendMessage({ fromRole:"student", usn:session.usn, email:session.email || "", studentName:session.name || "", token:Number.isInteger(token) ? token : null, orderId, text });
        document.getElementById("studentMessageText").value = "";
        await refreshStudentDashboard();
        alert("Message sent to the Xerox shop.");
    } catch (e) { alert(e.message || "Unable to send message."); }
}
function replyToOwnerMessage(existingMessage) {
    const box = document.getElementById("studentMessageText");
    if (!box) return;
    box.value = existingMessage ? `Reply: ${existingMessage}\\n\\n` : "";
    box.focus();
    box.scrollIntoView({ behavior: "smooth", block: "center" });
}
document.addEventListener("DOMContentLoaded", () => {
    refreshStudentDashboard();
    setInterval(refreshStudentDashboard, 2000);
    window.addEventListener("smart-xerox-queue-updated", refreshStudentDashboard);
});
