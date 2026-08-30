// =====================================================
// SMART XEROX - OWNER JAVASCRIPT
// FORGOT PASSWORD
// =====================================================

console.log("Owner JavaScript loaded successfully.");

// =====================================================
// BACKEND URL
// =====================================================

const OWNER_API_URL = "http://127.0.0.1:5000";

// =====================================================
// SHOW MESSAGE
// =====================================================

function showOwnerForgotMessage(message, type = "info") {

    const messageBox =
        document.getElementById("ownerMessage");

    if (!messageBox) {
        alert(message);
        return;
    }

    messageBox.textContent = message;
    messageBox.className = "owner-message " + type;
    messageBox.style.display = "block";
}

// =====================================================
// SAVE OWNER INFORMATION
// =====================================================

function saveOwnerRecoveryInformation() {

    const ownerIdField =
        document.getElementById("forgotOwnerId");

    const emailField =
        document.getElementById("forgotOwnerEmail");

    if (!ownerIdField || !emailField) {
        return;
    }

    const ownerId =
        ownerIdField.value.trim();

    const email =
        emailField.value.trim();

    if (ownerId) {
        sessionStorage.setItem(
            "ownerForgotId",
            ownerId
        );
    }

    if (email) {
        sessionStorage.setItem(
            "ownerForgotEmail",
            email
        );
    }
}

async function ownerLogin() {

    const ownerId =
        document.getElementById("ownerId").value.trim();

    const password =
        document.getElementById("ownerPassword").value;

    const message =
        document.getElementById("ownerMessage");


    if (ownerId === "" || password === "") {

        message.innerText =
            "Please enter Owner ID and Password.";

        message.className =
            "owner-message error";

        return;
    }


    try {

        const response = await fetch(
            "http://127.0.0.1:5000/api/owner/login",
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                body: JSON.stringify({
                    ownerId: ownerId,
                    password: password
                })
            }
        );


        const data = await response.json();


        if (response.ok) {

            message.innerText =
                "Login successful!";

            message.className =
                "owner-message success";


            window.location.href =
                "dashboard.html";

        } else {

            message.innerText =
                data.message ||
                "Invalid Owner ID or Password.";

            message.className =
                "owner-message error";
        }

    }

    catch (error) {

        console.error(
            "Owner Login Error:",
            error
        );


        message.innerText =
            "Unable to connect to server.";

        message.className =
            "owner-message error";
    }
}
window.ownerLogin = ownerLogin;
// =====================================================
// RESTORE OWNER INFORMATION
// =====================================================

function restoreOwnerRecoveryInformation() {

    const savedOwnerId =
        sessionStorage.getItem("ownerForgotId");

    const savedEmail =
        sessionStorage.getItem("ownerForgotEmail");

    const ownerIdField =
        document.getElementById("forgotOwnerId");

    const emailField =
        document.getElementById("forgotOwnerEmail");

    if (
        ownerIdField &&
        savedOwnerId
    ) {
        ownerIdField.value = savedOwnerId;
    }

    if (
        emailField &&
        savedEmail
    ) {
        emailField.value = savedEmail;
    }
}

// =====================================================
// GET OTP FROM SIX BOXES
// =====================================================

function getOwnerOTP() {

    const boxes =
        document.querySelectorAll(".owner-otp-box");

    let otp = "";

    boxes.forEach(function (box) {

        otp += box.value.trim();

    });

    return otp;
}

// =====================================================
// SAVE OTP
// =====================================================

function saveOwnerOTP() {

    const otp = getOwnerOTP();

    if (otp.length > 0) {

        sessionStorage.setItem(
            "ownerEnteredOTP",
            otp
        );

    }
}

// =====================================================
// RESTORE OTP
// IMPORTANT:
// OTP IS NOT CLEARED AFTER VERIFY
// =====================================================

function restoreOwnerOTP() {

    const savedOTP =
        sessionStorage.getItem(
            "ownerEnteredOTP"
        );

    if (!savedOTP) {
        return;
    }

    const boxes =
        Array.from(
            document.querySelectorAll(
                ".owner-otp-box"
            )
        );

    if (boxes.length !== 6) {
        console.error(
            "Expected 6 OTP boxes, found:",
            boxes.length
        );

        return;
    }

    boxes.forEach(function (box, index) {

        box.value =
            savedOTP.charAt(index);

    });

    console.log(
        "OTP restored and kept visible:",
        savedOTP
    );
}

// =====================================================
// OTP BOX FUNCTIONALITY
// =====================================================

function setupOwnerOTPBoxes() {

    const otpBoxes =
        Array.from(
            document.querySelectorAll(
                ".owner-otp-box"
            )
        );

    console.log(
        "OTP boxes found:",
        otpBoxes.length
    );

    if (otpBoxes.length !== 6) {

        console.error(
            "❌ Exactly 6 .owner-otp-box inputs are required."
        );

        return;
    }

    otpBoxes.forEach(function (box, index) {

        // =============================================
        // INPUT
        // =============================================

        box.addEventListener(
            "input",
            function () {

                this.value =
                    this.value.replace(/\D/g, "");

                // SAVE OTP IMMEDIATELY
                saveOwnerOTP();

                // Move to next box
                if (
                    this.value.length === 1 &&
                    index < otpBoxes.length - 1
                ) {

                    otpBoxes[index + 1].focus();

                }

            }
        );

        // =============================================
        // KEYBOARD
        // =============================================

        box.addEventListener(
            "keydown",
            function (event) {

                if (
                    event.key === "Backspace" &&
                    this.value === "" &&
                    index > 0
                ) {

                    otpBoxes[index - 1].focus();

                }

                if (
                    event.key === "ArrowLeft" &&
                    index > 0
                ) {

                    otpBoxes[index - 1].focus();

                }

                if (
                    event.key === "ArrowRight" &&
                    index < otpBoxes.length - 1
                ) {

                    otpBoxes[index + 1].focus();

                }

            }
        );

        // =============================================
        // PASTE OTP
        // =============================================

        box.addEventListener(
            "paste",
            function (event) {

                event.preventDefault();

                const pastedOTP =
                    event.clipboardData
                        .getData("text")
                        .replace(/\D/g, "")
                        .slice(0, 6);

                for (
                    let i = 0;
                    i < pastedOTP.length &&
                    i < otpBoxes.length;
                    i++
                ) {

                    otpBoxes[i].value =
                        pastedOTP[i];

                }

                // SAVE PASTED OTP
                saveOwnerOTP();

                if (pastedOTP.length > 0) {

                    const lastIndex =
                        Math.min(
                            pastedOTP.length - 1,
                            otpBoxes.length - 1
                        );

                    otpBoxes[lastIndex].focus();

                }

            }
        );

    });
}

// =====================================================
// SEND OWNER OTP
// =====================================================

async function sendOwnerOTP() {

    console.log(
        "🔵 SEND OWNER OTP STARTED"
    );

    const ownerIdField =
        document.getElementById(
            "forgotOwnerId"
        );

    const emailField =
        document.getElementById(
            "forgotOwnerEmail"
        );

    const sendButton =
        document.getElementById(
            "sendOwnerOtpBtn"
        );

    if (!ownerIdField || !emailField) {

        console.error(
            "Owner ID or Email field not found."
        );

        return;
    }

    const ownerId =
        ownerIdField.value.trim();

    const email =
        emailField.value.trim();

    // =============================================
    // VALIDATION
    // =============================================

    if (!ownerId) {

        showOwnerForgotMessage(
            "Please enter your Owner ID.",
            "error"
        );

        ownerIdField.focus();

        return;
    }

    if (!email) {

        showOwnerForgotMessage(
            "Please enter your registered email.",
            "error"
        );

        emailField.focus();

        return;
    }

    // =============================================
    // SAVE OWNER INFORMATION
    // DO NOT REMOVE IT
    // =============================================

    sessionStorage.setItem(
        "ownerForgotId",
        ownerId
    );

    sessionStorage.setItem(
        "ownerForgotEmail",
        email
    );

    // Reset only OTP verification status
    sessionStorage.removeItem(
        "ownerOtpVerified"
    );
    // =============================================
    // BUTTON
    // =============================================

    if (sendButton) {

        sendButton.disabled = true;

        sendButton.textContent =
            "Sending OTP...";

    }

    try {

        const response =
            await fetch(
                OWNER_API_URL +
                "/api/owner/forgot",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        ownerId: ownerId,

                        email: email

                    })
                }
            );

        const data =
            await response.json();

        console.log(
            "Owner forgot response:",
            data
        );

        if (!response.ok) {

            throw new Error(
                data.message ||
                "Unable to send OTP."
            );

        }
        
        // =============================================
        // KEEP OWNER ID + EMAIL
        // =============================================

        ownerIdField.value =
            ownerId;

        emailField.value =
            email;

            
        // =============================================
        // SUCCESS MESSAGE
        // =============================================

        showOwnerForgotMessage(
            "OTP sent successfully. Please check your email.",
            "success"
        );

        // =============================================
        // MOVE SLIGHTLY DOWN TO OTP SECTION
        // =============================================

        const otpSection =
            document.getElementById(
                "ownerOtpSection"
            );

        if (otpSection) {

            otpSection.style.display =
                "block";

            otpSection.hidden = false;

            otpSection.scrollIntoView({
                behavior: "smooth",
                block: "center"
            });

        }

        // =============================================
        // FOCUS FIRST OTP BOX
        // =============================================

        const firstOTPBox =
            document.querySelector(
                ".owner-otp-box"
            );

        if (firstOTPBox) {

            firstOTPBox.focus();

        }

    }

    catch (error) {

        console.error(
            "❌ Owner Send OTP Error:",
            error
        );

        showOwnerForgotMessage(
            error.message ||
            "Unable to send OTP.",
            "error"
        );

    }

    finally {

        if (sendButton) {

            sendButton.disabled =
                false;

            sendButton.textContent =
                "Send OTP";

        }

    }
}

// =====================================================
// VERIFY OWNER OTP
// =====================================================

async function verifyOwnerOTP() {

    console.log(
        "🔵 VERIFY OWNER OTP BUTTON CLICKED"
    );

    // =============================================
    // GET OTP BOXES
    // =============================================

    const otpBoxes =
        Array.from(
            document.querySelectorAll(
                ".owner-otp-box"
            )
        );

    console.log(
        "OTP boxes found:",
        otpBoxes.length
    );

    if (otpBoxes.length !== 6) {

        console.error(
            "❌ Expected 6 OTP boxes, found:",
            otpBoxes.length
        );

        showOwnerForgotMessage(
            "OTP input fields not found.",
            "error"
        );

        return;
    }

    // =============================================
    // READ OTP
    // IMPORTANT:
    // READ IT BEFORE DOING ANYTHING ELSE
    // =============================================

    const enteredOTP =
        otpBoxes
            .map(function (box) {
                return box.value.trim();
            })
            .join("");

    console.log(
        "Entered OTP:",
        enteredOTP
    );

    // =============================================
    // SAVE OTP IMMEDIATELY
    // THIS IS THE IMPORTANT PART
    // =============================================

    sessionStorage.setItem(
        "ownerEnteredOTP",
        enteredOTP
    );

    // =============================================
    // VALIDATION
    // =============================================

    if (enteredOTP.length !== 6) {

        showOwnerForgotMessage(
            "Please enter the complete 6-digit OTP.",
            "error"
        );

        // Keep entered OTP visible
        restoreOwnerOTP();

        return;
    }

    // =============================================
    // GET OWNER ID + EMAIL
    // =============================================

    const ownerId =
        sessionStorage.getItem(
            "ownerForgotId"
        );

    const email =
        sessionStorage.getItem(
            "ownerForgotEmail"
        );

    console.log(
        "Owner ID:",
        ownerId
    );

    console.log(
        "Email:",
        email
    );

    if (!ownerId || !email) {

        showOwnerForgotMessage(
            "Owner information is missing. Please request OTP again.",
            "error"
        );

        // KEEP OTP
        restoreOwnerOTP();

        return;
    }

    // =============================================
    // BUTTON
    // =============================================

    const verifyButton =
        document.getElementById(
            "verifyOwnerOtpBtn"
        );

    if (verifyButton) {

        verifyButton.disabled =
            true;

        verifyButton.textContent =
            "Verifying...";

    }

    try {

        const response =
            await fetch(
                OWNER_API_URL +
                "/api/owner/verify-otp",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        ownerId:
                            ownerId,

                        email:
                            email,

                        otp:
                            enteredOTP

                    })
                }
            );

        const data =
            await response.json();

        console.log(
            "OTP verification response:",
            data
        );

        // =============================================
        // WRONG OTP
        // =============================================

        if (!response.ok) {

            showOwnerForgotMessage(
                data.message ||
                "Invalid OTP.",
                "error"
            );

            alert(
                data.message ||
                "Invalid OTP."
            );

            // VERY IMPORTANT
            // PUT OTP BACK INTO BOXES
            restoreOwnerOTP();

            return;
        }

        // =============================================
        // CORRECT OTP
        // =============================================

        sessionStorage.setItem(
            "ownerOtpVerified",
            "true"
        );

        // Keep OTP permanently during this flow
        sessionStorage.setItem(
            "ownerEnteredOTP",
            enteredOTP
        );

        // =============================================
        // SUCCESS MESSAGE
        // =============================================

        showOwnerForgotMessage(
            "✓ OTP verified successfully!",
            "success"
        );

        alert(
            "OTP verified successfully."
        );

        console.log(
            "🟢 OTP VERIFIED SUCCESSFULLY"
        );

        // =============================================
        // RESTORE OTP
        // =============================================

        restoreOwnerOTP();

        // =============================================
        // KEEP OTP SECTION VISIBLE
        // =============================================

        const otpSection =
            document.getElementById(
                "ownerOtpSection"
            );

        if (otpSection) {

            otpSection.style.display =
                "block";

            otpSection.hidden =
                false;

            otpSection.style.visibility =
                "visible";

            otpSection.style.opacity =
                "1";

        }

        // =============================================
        // SHOW PASSWORD SECTION
        // =============================================

        const passwordSection =
            document.getElementById(
                "ownerPasswordSection"
            );

        if (passwordSection) {

            passwordSection.style.display =
                "block";

            passwordSection.hidden =
                false;

            passwordSection.style.visibility =
                "visible";

            passwordSection.style.opacity =
                "1";

            const newPasswordField =
                document.getElementById("newOwnerPassword");

            const confirmPasswordField =
                document.getElementById("confirmNewOwnerPassword");

            const resetButton =
                document.getElementById("resetOwnerPasswordBtn");

            if (newPasswordField) newPasswordField.disabled = false;
            if (confirmPasswordField) confirmPasswordField.disabled = false;
            if (resetButton) resetButton.disabled = false;

            // Slight movement down
            setTimeout(function () {

                passwordSection.scrollIntoView({
                    behavior: "smooth",
                    block: "center"
                });

            }, 300);

        }

    }

    catch (error) {

        console.error(
            "❌ OTP Verification Error:",
            error
        );

        showOwnerForgotMessage(
            error.message ||
            "OTP verification failed.",
            "error"
        );

        // KEEP OTP
        restoreOwnerOTP();

    }

    finally {

        if (verifyButton) {

            verifyButton.disabled =
                false;

            verifyButton.textContent =
                "Verify OTP";

        }

    }
}

// =====================================================
// RESET OWNER PASSWORD
// =====================================================

async function resetOwnerPassword() {

    console.log(
        "🔵 RESET OWNER PASSWORD STARTED"
    );

    const newPasswordField =
        document.getElementById(
            "newOwnerPassword"
        );

    const confirmPasswordField =
        document.getElementById(
            "confirmNewOwnerPassword"
        );

    const resetButton =
        document.getElementById(
            "resetOwnerPasswordBtn"
        );

    const ownerIdField =
        document.getElementById(
            "forgotOwnerId"
        );

    const emailField =
        document.getElementById(
            "forgotOwnerEmail"
        );

    if (
        !newPasswordField ||
        !confirmPasswordField
    ) {

        showOwnerForgotMessage(
            "Password fields not found.",
            "error"
        );

        return;
    }

    const newPassword =
        newPasswordField.value;

    const confirmPassword =
        confirmPasswordField.value;

    // =============================================
    // OWNER ID + EMAIL
    // =============================================

    let ownerId =
        ownerIdField ?
        ownerIdField.value.trim() :
        "";

    let email =
        emailField ?
        emailField.value.trim() :
        "";

    if (!ownerId) {

        ownerId =
            sessionStorage.getItem(
                "ownerForgotId"
            ) || "";

    }

    if (!email) {

        email =
            sessionStorage.getItem(
                "ownerForgotEmail"
            ) || "";

    }

    // =============================================
    // OTP VERIFIED?
    // =============================================

    const otpVerified =
        sessionStorage.getItem(
            "ownerOtpVerified"
        );

    // =============================================
    // VALIDATION
    // =============================================

    if (!ownerId || !email) {

        showOwnerForgotMessage(
            "Owner ID and email are missing.",
            "error"
        );

        return;
    }

    if (otpVerified !== "true") {

        showOwnerForgotMessage(
            "Please verify the OTP first.",
            "error"
        );

        return;
    }

    if (!newPassword) {

        showOwnerForgotMessage(
            "Please enter a new password.",
            "error"
        );

        newPasswordField.focus();

        return;
    }

    if (newPassword.length < 6) {

        showOwnerForgotMessage(
            "Password must contain at least 6 characters.",
            "error"
        );

        return;
    }

    if (!confirmPassword) {

        showOwnerForgotMessage(
            "Please confirm your new password.",
            "error"
        );

        confirmPasswordField.focus();

        return;
    }

    if (newPassword !== confirmPassword) {

        showOwnerForgotMessage(
            "Passwords do not match.",
            "error"
        );

        return;
    }

    // =============================================
    // BUTTON
    // =============================================

    if (resetButton) {

        resetButton.disabled =
            true;

        resetButton.textContent =
            "Resetting Password...";

    }

    try {

        const response =
            await fetch(
                OWNER_API_URL +
                "/api/owner/reset-password",
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        ownerId:
                            ownerId,

                        email:
                            email,

                        password:
                            newPassword

                    })
                }
            );

        const data =
            await response.json();

        console.log(
            "Password reset response:",
            data
        );

        if (!response.ok) {

            throw new Error(
                data.message ||
                "Password reset failed."
            );

        }

        // =============================================
        // SUCCESS
        // =============================================

        showOwnerForgotMessage(
            "✓ Password reset successfully! You can now login with your new password.",
            "success"
        );

        alert(
            "Password reset successfully!"
        );

        console.log(
            "🟢 PASSWORD RESET SUCCESSFULLY"
        );

        // =============================================
        // ONLY NOW CLEAR EVERYTHING
        // =============================================

        sessionStorage.removeItem(
            "ownerForgotId"
        );

        sessionStorage.removeItem(
            "ownerForgotEmail"
        );

        sessionStorage.removeItem(
            "ownerOtpVerified"
        );

        sessionStorage.removeItem(
            "ownerEnteredOTP"
        );

        // =============================================
        // REDIRECT
        // =============================================

        setTimeout(function () {

            window.location.href =
                "login.html";

        }, 2500);

    }

    catch (error) {

        console.error(
            "❌ Owner Password Reset Error:",
            error
        );

        showOwnerForgotMessage(
            "✗ " +
            (
                error.message ||
                "Unable to reset password."
            ),
            "error"
        );

    }

    finally {

        if (resetButton) {

            resetButton.disabled =
                false;

            resetButton.textContent =
                "Reset Password";

        }

    }
}

// =====================================================
// PAGE LOAD
// =====================================================

document.addEventListener(
    "DOMContentLoaded",
    function () {

        if (!document.getElementById("ownerForgotStep1")) {
            return;
        }

        console.log(
            "Owner Forgot Password page loaded."
        );

        // Restore Owner ID + Email
        restoreOwnerRecoveryInformation();

        // Restore OTP only on the owner forgot-password page
        restoreOwnerOTP();

        // Setup six OTP boxes
        setupOwnerOTPBoxes();

        const otpSection =
            document.getElementById("ownerOtpSection");

        const passwordSection =
            document.getElementById("ownerPasswordSection");

        const otpVerified =
            sessionStorage.getItem("ownerOtpVerified") === "true";

        if (otpSection && sessionStorage.getItem("ownerForgotId")) {
            otpSection.style.display = "block";
        }

        if (passwordSection && otpVerified) {
            passwordSection.style.display = "block";
        }

        const newPasswordField =
            document.getElementById("newOwnerPassword");

        const confirmPasswordField =
            document.getElementById("confirmNewOwnerPassword");

        const ownerResetButton =
            document.getElementById("resetOwnerPasswordBtn");

        if (!otpVerified) {
            if (newPasswordField) newPasswordField.disabled = true;
            if (confirmPasswordField) confirmPasswordField.disabled = true;
            if (ownerResetButton) ownerResetButton.disabled = true;
        }

        // =============================================
        // SEND BUTTON
        // =============================================

        const sendButton =
            document.getElementById(
                "sendOwnerOtpBtn"
            );

        if (sendButton) {

            sendButton.addEventListener(
                "click",
                sendOwnerOTP
            );

        }

        // =============================================
        // VERIFY BUTTON
        // =============================================

        const verifyButton =
            document.getElementById(
                "verifyOwnerOtpBtn"
            );

        if (verifyButton) {

            verifyButton.addEventListener(
                "click",
                verifyOwnerOTP
            );

        }

        // =============================================
        // RESET BUTTON
        // =============================================

        const resetButton =
            document.getElementById(
                "resetOwnerPasswordBtn"
            );

        if (resetButton) {

            resetButton.addEventListener(
                "click",
                resetOwnerPassword
            );

        }

        console.log(
            "✅ Owner Forgot Password events connected."
        );

    }
);
    
// =====================================================
// OWNER QUEUE MANAGEMENT
// =====================================================

let selectedOwnerOrderId = null;
let ownerRefreshTimer = null;

function ownerToday() {
    return SmartXeroxQueue.localDateKey();
}

async function getOwnerOrders() {
    return SmartXeroxQueue.getOrders(ownerToday());
}

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, c => ({
        "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
    }[c]));
}

function formatDateTime(timestamp) {
    if (!timestamp) return "—";
    const date = new Date(Number(timestamp));
    return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function statusBadge(status) {
    const safe = ["WAITING","PRINTING","COMPLETED","CANCELLED"].includes(status) ? status : "WAITING";
    return `<span class="status-badge status-${safe.toLowerCase()}">${safe}</span>`;
}

function renderOwnerStats(orders) {
    const counts = {
        total: orders.length,
        waiting: orders.filter(o => o.status === "WAITING").length,
        printing: orders.filter(o => o.status === "PRINTING").length,
        completed: orders.filter(o => o.status === "COMPLETED").length,
        cancelled: orders.filter(o => o.status === "CANCELLED").length
    };

    ["totalOrders","waitingOrders","printingOrders","completedOrders","cancelledOrders"].forEach((id, i) => {
        const el = document.getElementById(id);
        if (el) el.textContent = [counts.total, counts.waiting, counts.printing, counts.completed, counts.cancelled][i];
    });

    const current = orders.find(o => o.status === "PRINTING");
    const next = orders.find(o => o.status === "WAITING");
    const currentEl = document.getElementById("currentOrder");
    if (currentEl) {
        currentEl.innerHTML = current
            ? `<strong>Token #${current.token}</strong> is currently being printed.`
            : `<span>No order is currently being printed.</span>${next ? ` Next: Token #${next.token}.` : ""}`;
    }
}

function renderOwnerQueue(orders) {
    const containers = [
        document.getElementById("ownerQueueList"),
        document.getElementById("ownerOverviewQueueList"),
        document.getElementById("queueList")
    ].filter(Boolean);
    const visibleQueueOrders = orders.filter(o => o.status !== "CANCELLED");
    const waiting = visibleQueueOrders.filter(o => o.status === "WAITING");
    const printing = visibleQueueOrders.find(o => o.status === "PRINTING");

    const html = visibleQueueOrders.map(order => `
        <div class="owner-order-item ${order.status === "PRINTING" ? "active-order" : ""}">
            <div>
                <h3>Token #${order.token}</h3>
                <p>${escapeHtml(order.studentName)}${order.usn ? ` · ${escapeHtml(order.usn)}` : ""}</p>
                <p>Cost: ₹${Number(order.cost).toFixed(2)} · ${statusBadge(order.status)}</p>
            </div>
            <div class="order-actions">
                <button type="button" onclick="selectOwnerOrder('${escapeHtml(order.id)}')">Details</button>
                ${order.status === "WAITING" ? `<button type="button" class="owner-primary-btn compact-btn" onclick="startPrinting('${escapeHtml(order.id)}')">Print</button>` : ""}
                ${order.status === "PRINTING" ? `<button type="button" class="owner-primary-btn compact-btn" onclick="completeOrder('${escapeHtml(order.id)}')">Complete</button>` : ""}
                ${order.status === "COMPLETED" && order.collectionStatus !== "COLLECTED" ? `<button type="button" onclick="markCollected('${escapeHtml(order.id)}')">Mark as Collected</button>` : ""}
            </div>
        </div>
    `).join("");

    containers.forEach(container => {
        container.innerHTML = html || "<p>No orders in today's queue.</p>";
    });

    const printingEl = document.getElementById("printingOrder");
    if (printingEl) printingEl.innerHTML = printing
        ? `<strong>Token #${printing.token}</strong> — ${escapeHtml(printing.studentName)} ${statusBadge(printing.status)}`
        : "<p>No order is currently printing.</p>";

    const nextEl = document.getElementById("nextOrder");
    if (nextEl) nextEl.innerHTML = waiting[0]
        ? `<strong>Token #${waiting[0].token}</strong> — ${escapeHtml(waiting[0].studentName)} ${statusBadge(waiting[0].status)}`
        : "<p>No waiting order.</p>";
}

function renderTodaysOrders(orders) {
    const table = document.getElementById("todayOrdersBody");
    if (!table) return;
    table.innerHTML = orders.map(o => `
        <tr>
            <td><strong>#${o.token}</strong></td>
            <td>${escapeHtml(o.studentName)}</td>
            <td>${escapeHtml(o.usn || "—")}</td>
            <td>${escapeHtml(o.email || "—")}</td>
            <td>${formatDateTime(o.createdAt)}</td>
            <td>₹${Number(o.cost).toFixed(2)}</td>
            <td>${statusBadge(o.status)}</td>
            <td><button type="button" onclick="selectOwnerOrder('${escapeHtml(o.id)}')">View</button></td>
        </tr>
    `).join("") || `<tr><td colspan="8">No orders today.</td></tr>`;
}

function renderUncollected(orders) {
    const box = document.getElementById("uncollectedList");
    if (!box) return;
    const items = orders.filter(o => o.status === "COMPLETED" && o.collectionStatus !== "COLLECTED");
    box.innerHTML = items.map(o => `
        <div class="owner-order-item">
            <div>
                <h3>Token #${o.token}</h3>
                <p>Completed: ${formatDateTime(o.completedAt)}</p>
                <p>Collection: <strong>NOT_COLLECTED</strong></p>
                <p class="warning-note">Please collect your Xerox within 1–2 days. Uncollected documents may be subject to the shop's applicable policy/fine.</p>
            </div>
            <div class="order-actions">
                <button type="button" onclick="sendReminder('${escapeHtml(o.id)}')">Send Reminder</button>
                <button type="button" onclick="markCollected('${escapeHtml(o.id)}')">Mark as Collected</button>
            </div>
        </div>
    `).join("") || "<p>No completed orders are awaiting collection.</p>";
}

function renderOwnerDetails(orders) {
    const box = document.getElementById("orderDetails");
    if (!box) return;
    const order = orders.find(o => o.id === selectedOwnerOrderId);
    if (!order) {
        box.innerHTML = "<p>Select an order to view its complete details.</p>";
        return;
    }
    const bwPages = [];
    for (let p = order.pageStart; p <= order.pageEnd; p++) {
        if (!order.colorPages.includes(p)) bwPages.push(p);
    }
    box.innerHTML = `
        <div class="detail-grid">
            <div><strong>Token</strong><span>#${order.token}</span></div>
            <div><strong>Student Name</strong><span>${escapeHtml(order.studentName)}</span></div>
            <div><strong>USN</strong><span>${escapeHtml(order.usn || "—")}</span></div>
            <div><strong>Email</strong><span>${escapeHtml(order.email || "—")}</span></div>
            <div><strong>Document</strong><span>${escapeHtml(order.documentName)}</span></div>
            <div><strong>Print Type</strong><span>${escapeHtml(order.printType)}</span></div>
            <div><strong>Pages</strong><span>${order.pageStart}–${order.pageEnd}</span></div>
            <div><strong>Color Pages</strong><span>${order.colorPages.length ? order.colorPages.join(", ") : "None"}</span></div>
            <div><strong>B/W Pages</strong><span>${bwPages.length ? bwPages.join(", ") : "None"}</span></div>
            <div><strong>Copies</strong><span>${order.copies}</span></div>
            <div><strong>Binding</strong><span>${order.binding ? "Yes" : "No"}</span></div>
            <div><strong>Cost</strong><span>₹${Number(order.cost).toFixed(2)}</span></div>
            <div><strong>Status</strong><span>${statusBadge(order.status)}</span></div>
            <div><strong>Collection</strong><span>${order.collectionStatus}</span></div>
            <div><strong>Created</strong><span>${formatDateTime(order.createdAt)}</span></div>
            <div><strong>Started</strong><span>${formatDateTime(order.printingStartedAt)}</span></div>
            <div><strong>Completed</strong><span>${formatDateTime(order.completedAt)}</span></div>
            <div><strong>Collected</strong><span>${formatDateTime(order.collectedAt)}</span></div>
        </div>
        <p class="detail-instructions"><strong>Instructions:</strong> ${escapeHtml(order.instructions || "None")}</p>
        <button type="button" onclick="openOrderDocument('${escapeHtml(order.id)}')">Open Document</button>
        <button type="button" onclick="messageStudentFromOrder('${escapeHtml(order.usn)}', ${Number(order.token) || "null"})">Message Student</button>
    `;
}

async function refreshOwnerDashboard() {
    if (!window.SmartXeroxQueue) return;
    try {
        const orders = (await getOwnerOrders()).sort((a,b) => a.token - b.token);
        renderOwnerStats(orders);
        renderOwnerQueue(orders);
        renderTodaysOrders(orders);
        renderUncollected(orders);
        renderOwnerDetails(orders);
        await loadOwnerMessages();

        // Keep the section the owner selected. The two-second live refresh must
        // never reset Notifications (or any other tab) back to Overview.
        const target = activeOwnerTab || "overview";
        document.querySelectorAll("[data-owner-tab]").forEach(btn => {
            const isActive = btn.dataset.ownerTab === target;
            btn.classList.toggle("active", isActive);
            btn.setAttribute("aria-selected", isActive ? "true" : "false");
        });
        document.querySelectorAll(".owner-tab-panel").forEach(panel => {
            panel.classList.toggle("active", panel.id === `owner-panel-${target}`);
        });
    } catch (error) {
        console.error("Owner queue refresh error:", error);
    }
}

function selectOwnerOrder(id) {
    selectedOwnerOrderId = String(id);
    document.querySelectorAll("[data-owner-tab]").forEach(btn => btn.classList.remove("active"));
    const detailsTab = document.querySelector('[data-owner-tab="details"]');
    if (detailsTab) detailsTab.classList.add("active");
    document.querySelectorAll(".owner-tab-panel").forEach(panel => panel.classList.remove("active"));
    const panel = document.getElementById("owner-panel-details");
    if (panel) panel.classList.add("active");
    refreshOwnerDashboard();
}

function testBrowserPrinter() {
    alert("Your browser's printer dialog will provide printer selection, paper size (such as A4), orientation and other available settings. Connect/configure the physical printer in your computer's system printer settings first.");
    window.print();
}

function ensurePrintPreviewModal() {
    let modal = document.getElementById("ownerPrintPreviewModal");
    if (modal) return modal;
    modal = document.createElement("div");
    modal.id = "ownerPrintPreviewModal";
    modal.className = "owner-print-modal";
    modal.innerHTML = `
      <div class="owner-print-dialog" role="dialog" aria-modal="true" aria-labelledby="ownerPrintTitle">
        <div class="owner-print-header">
          <div>
            <span class="eyebrow">PRINT PREVIEW</span>
            <h2 id="ownerPrintTitle">Preview Xerox</h2>
            <p id="ownerPrintMeta">Review the student's saved printing settings before sending it to the printer.</p>
          </div>
          <button type="button" class="owner-print-close" onclick="closePrintPreview()" aria-label="Close">×</button>
        </div>
        <div class="owner-print-body">
          <div class="print-preview-toolbar">
            <span class="print-ready-dot"></span>
            <strong>Ready to print</strong>
            <span class="print-toolbar-hint">The student's selected pages and print type are already saved.</span>
          </div>
          <iframe id="ownerPrintFrame" title="PDF print preview" loading="eager"></iframe>
        </div>
        <div class="owner-print-footer">
          <div class="owner-print-settings">
            <span>✓ Student page range</span>
            <span>✓ B/W / Color / Mixed</span>
            <span>✓ Copies & binding</span>
            <small>Paper size, portrait/landscape and the connected printer are chosen in the real system print dialog.</small>
          </div>
          <div class="owner-print-actions">
            <button type="button" class="owner-secondary-btn" onclick="closePrintPreview()">Cancel</button>
            <button type="button" class="owner-secondary-btn" id="ownerOpenPrintBtn">Open Printer Preview</button>
            <button type="button" class="owner-primary-btn" id="ownerPrintNowBtn">🖨 Print Xerox</button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(modal);
    return modal;
}

function closePrintPreview() {
    const modal = document.getElementById("ownerPrintPreviewModal");
    if (modal) {
        modal.classList.remove("open");
        const frame = document.getElementById("ownerPrintFrame");
        if (frame) frame.src = "about:blank";
    }
}

function launchSystemPrint(order, markPrinting) {
    // Browser security prevents a web page from silently selecting a USB
    // printer. We render the student's saved pages into a print-ready window,
    // then call the real browser/OS print dialog. That dialog exposes the
    // printers and options installed on the owner's PC (A4/A3, orientation,
    // duplex, colour, copies, etc.).
    const printWindow = window.open("", "_blank", "width=1200,height=900");
    if (!printWindow) {
        throw new Error("Please allow pop-ups for Smart Xerox to open the printer preview.");
    }

    const source = String(order.documentData || "");
    if (!source) {
        printWindow.close();
        throw new Error("The uploaded document is unavailable for this order.");
    }

    const start = Math.max(1, Number(order.pageStart) || 1);
    const end = Math.max(start, Number(order.pageEnd) || start);
    const copies = Math.max(1, Number(order.copies) || 1);
    const printType = String(order.printType || "bw").toLowerCase();
    const colorPages = Array.isArray(order.colorPages) ? order.colorPages.map(Number).filter(Number.isFinite) : [];
    const safeTitle = String(order.documentName || "Xerox Document").replace(/[<>&"]/g, "");
    const sourceJson = JSON.stringify(source).replace(/</g, "\\u003c");

    printWindow.document.open();
    printWindow.document.write(`<!doctype html>
<html>
<head>
<meta charset="utf-8">
<title>Smart Xerox — Print Preview · Token #${Number(order.token) || ""}</title>
<style>
@page { size: A4; margin: 0; }
html,body{margin:0;padding:0;background:#525659;color:#172033;font-family:Arial,sans-serif}
.top{position:fixed;top:0;left:0;right:0;height:64px;box-sizing:border-box;background:#fff;
display:flex;align-items:center;justify-content:space-between;padding:0 20px;z-index:10;
box-shadow:0 2px 10px rgba(0,0,0,.18)}
.top strong{font-size:16px}.top .meta{font-size:12px;color:#667085;text-align:right}
.viewer{padding:86px 28px 40px;min-height:100vh;box-sizing:border-box}
.page{width:210mm;min-height:297mm;box-sizing:border-box;background:#fff;margin:0 auto 24px;
padding:10mm;box-shadow:0 3px 16px rgba(0,0,0,.25);overflow:hidden;display:flex;align-items:flex-start;justify-content:center}
.page canvas{max-width:100%;height:auto;display:block}
.status{max-width:760px;margin:110px auto 20px;background:#fff;border-radius:16px;padding:28px;
box-shadow:0 12px 35px rgba(0,0,0,.2);text-align:center}
.status h2{margin:0 0 8px}.status p{color:#667085}
@media print{
  html,body{background:#fff}
  .top,.status{display:none!important}
  .viewer{padding:0}
  .page{width:210mm;height:297mm;min-height:297mm;margin:0;padding:10mm;box-shadow:none;page-break-after:always;break-after:page}
  .page:last-child{page-break-after:auto}
}
</style>
</head>
<body>
<div class="top">
  <strong>Smart Xerox — Print Preview</strong>
  <div class="meta">Token #${Number(order.token) || ""} · ${safeTitle}<br>
  ${String(order.printType || "B/W").toUpperCase()} · Pages ${start}–${end} · ${copies} copy/copies</div>
</div>
<div id="viewer" class="viewer">
  <div id="status" class="status">
    <h2>Preparing print preview…</h2>
    <p>Rendering the student's selected pages. The printer dialog will open when the preview is ready.</p>
  </div>
</div>
<script src="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.min.js"><\/script>
<script>
(function(){
  const source = ${sourceJson};
  const start = ${start};
  const end = ${end};
  const copies = ${copies};
  const type = ${JSON.stringify(printType)};
  const colorPages = ${JSON.stringify(colorPages)};
  const viewer = document.getElementById("viewer");
  const status = document.getElementById("status");

  function isBW(pageNo) {
    if (type === "color") return false;
    if (type === "mixed") return colorPages.indexOf(pageNo) === -1;
    return true;
  }

  async function render(){
    if (!window.pdfjsLib) throw new Error("PDF preview library could not be loaded.");
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.10.377/pdf.worker.min.js";
    const pdf = await pdfjsLib.getDocument(source).promise;
    const last = Math.min(end, pdf.numPages);
    if (start > pdf.numPages) throw new Error("The saved page range is outside the uploaded document.");

    viewer.innerHTML = "";
    for (let copy=1; copy<=copies; copy++) {
      for (let pageNo=start; pageNo<=last; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const viewport = page.getViewport({scale:1.45});
        const wrapper = document.createElement("section");
        wrapper.className = "page";
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d");
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        if (isBW(pageNo)) canvas.style.filter = "grayscale(1)";
        wrapper.appendChild(canvas);
        viewer.appendChild(wrapper);
        await page.render({canvasContext:ctx, viewport:viewport}).promise;
      }
    }
    setTimeout(function(){
      window.focus();
      window.print();
    }, 500);
  }

  render().catch(function(err){
    status.innerHTML = "<h2>Unable to prepare print preview</h2><p>" +
      String(err.message || err) +
      "</p><p>You can close this window and try Print again.</p>";
  });
})();
<\/script>
</body>
</html>`);
    printWindow.document.close();

    if (markPrinting) {
        SmartXeroxQueue.updateOrder(order.id, {
            status: "PRINTING",
            printingStartedAt: new Date().toISOString()
        }).then(() => {
            SmartXeroxQueue.broadcast();
            refreshOwnerDashboard();
        }).catch(err => console.error("Unable to update printing status:", err));
    }
}


function openPrintPreview(order) {
    const modal = ensurePrintPreviewModal();
    const frame = document.getElementById("ownerPrintFrame");
    const meta = document.getElementById("ownerPrintMeta");
    const printBtn = document.getElementById("ownerPrintNowBtn");
    const openBtn = document.getElementById("ownerOpenPrintBtn");

    if (meta) {
        const range = order.pageStart && order.pageEnd
            ? `Pages ${order.pageStart}–${order.pageEnd}`
            : "Student-selected pages";
        meta.textContent = `Token #${order.token} · ${order.documentName || "Document"} · ${String(order.printType || "bw").toUpperCase()} · ${range} · ${order.copies || 1} copy/copies`;
    }
    if (frame) frame.src = order.documentData;

    if (openBtn) {
        openBtn.onclick = () => {
            try {
                launchSystemPrint(order, false);
            } catch (e) {
                alert(e.message || "Unable to open printer preview.");
            }
        };
    }

    if (printBtn) {
        printBtn.onclick = async () => {
            try {
                // First reserve the order as PRINTING, then open the real printer workflow.
                const updated = await SmartXeroxQueue.updateOrder(order.id, {
                    status: "PRINTING",
                    printingStartedAt: new Date().toISOString()
                });
                SmartXeroxQueue.broadcast();
                await refreshOwnerDashboard();
                closePrintPreview();
                launchSystemPrint(updated, false);
            } catch (e) {
                alert(e.message || "Unable to open the printer.");
            }
        };
    }
    modal.classList.add("open");
}

async function startPrinting(id) {
    try {
        const orders = await getOwnerOrders();
        const order = orders.find(o => o.id === String(id));
        if (!order) throw new Error("Order not found.");
        if (orders.some(o => o.status === "PRINTING")) throw new Error("Another order is currently being printed.");
        if (order.status !== "WAITING") throw new Error("Only WAITING orders can start printing.");
        if (!order.documentData) throw new Error("The uploaded document is unavailable for this order.");

        // Opening Print on the queue first shows a preview. The order becomes
        // PRINTING only when the owner chooses the final Print Xerox action.
        openPrintPreview(order);
    } catch (error) {
        alert(error.message || "Unable to open print preview.");
    }
}

async function completeOrder(id) {
    try {
        await SmartXeroxQueue.updateOrder(String(id), { status: "COMPLETED" });
        SmartXeroxQueue.broadcast();
        await refreshOwnerDashboard();
    } catch (error) {
        alert(error.message || "Unable to complete order.");
    }
}

async function markCollected(id) {
    try {
        await SmartXeroxQueue.updateOrder(String(id), { collectionStatus: "COLLECTED" });
        SmartXeroxQueue.broadcast();
        await refreshOwnerDashboard();
    } catch (error) {
        alert(error.message || "Unable to mark order as collected.");
    }
}

async function sendReminder(id) {
    try {
        const response = await fetch(`${SmartXeroxQueue.API}/${encodeURIComponent(id)}/reminder`, { method: "POST" });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || "Unable to send reminder.");
        alert(data.message);
    } catch (error) {
        alert(error.message || "Unable to send reminder.");
    }
}

function openOrderDocument(id) {
    getOwnerOrders().then(orders => {
        const order = orders.find(o => o.id === String(id));
        if (!order || !order.documentData) {
            alert("The uploaded document is unavailable for this order.");
            return;
        }
        const w = window.open(order.documentData, "_blank");
        if (!w) alert("Please allow pop-ups to open the uploaded document.");
    });
}

function messageStudentFromOrder(usn, token) {
    const usnBox = document.getElementById("ownerReplyUsn");
    const textBox = document.getElementById("ownerReplyText");
    if (usnBox) usnBox.value = usn || "";
    if (textBox) textBox.value = token ? `Regarding Token #${token}: ` : "";
    document.querySelectorAll("[data-owner-tab]").forEach(btn => btn.classList.toggle("active", btn.dataset.ownerTab === "notifications"));
    document.querySelectorAll(".owner-tab-panel").forEach(panel => panel.classList.remove("active"));
    document.getElementById("owner-panel-notifications")?.classList.add("active");
    textBox?.focus();
}

async function loadOwnerMessages() {
    const box = document.getElementById("ownerMessagesList");
    if (!box || !window.SmartXeroxQueue) return;
    try {
        const messages = await SmartXeroxQueue.getMessages("");
        const incoming = messages.filter(m => m.fromRole === "student");
        const unread = incoming.filter(m => !m.readByOwner).length;
        const badge = document.getElementById("ownerUnreadBadge");
        if (badge) { badge.textContent = unread; badge.hidden = unread === 0; }
        box.innerHTML = messages.length ? messages.slice(-50).reverse().map(m => `
            <article class="message-item ${!m.readByOwner && m.fromRole === "student" ? "message-unread" : ""}">
                <div class="message-head">
                    <div><strong>${escapeHtml(m.fromRole === "student" ? (m.studentName || "Student") : "Owner")}</strong>
                    <span class="message-meta">${escapeHtml(m.usn || "")} · ${formatDateTime(m.createdAt)}</span></div>
                    ${!m.readByOwner && m.fromRole === "student" ? '<span class="message-new-label">NEW</span>' : ''}
                </div>
                <p>${escapeHtml(m.text)}</p>
                ${m.token ? `<small class="message-token">Token #${m.token}</small>` : ""}
                ${m.fromRole === "student" ? `<div class="message-actions"><button type="button" class="message-reply-btn" onclick="messageStudentFromOrder('${escapeHtml(m.usn)}', ${Number(m.token) || "null"})">Reply to Student</button></div>` : ""}
            </article>
        `).join("") : '<p class="empty-message">No messages yet.</p>';
    } catch (error) {
        console.error("Owner messages error:", error);
    }
}

async function sendOwnerMessage() {
    const usn = document.getElementById("ownerReplyUsn")?.value.trim();
    const text = document.getElementById("ownerReplyText")?.value.trim();
    const button = document.querySelector(".message-composer-owner button");
    if (!usn || !text) {
        alert("Enter the student's USN and a message.");
        return;
    }
    if (button) { button.disabled = true; button.textContent = "Sending…"; }
    try {
        await SmartXeroxQueue.sendMessage({ fromRole: "owner", usn, text });
        document.getElementById("ownerReplyText").value = "";
        await loadOwnerMessages();
        alert("Message sent to the student's dashboard.");
    } catch (error) {
        alert(error.message || "Unable to send message.");
    } finally {
        if (button) { button.disabled = false; button.textContent = "Send Message"; }
    }
}

let activeOwnerTab = "overview";

function applyOwnerTab(target) {
    const allowed = ["overview","queue","orders","details","collection","notifications","printer","about"];
    if (!allowed.includes(target)) target = "overview";

    activeOwnerTab = target;

    document.querySelectorAll("[data-owner-tab]").forEach(btn => {
        const isActive = btn.dataset.ownerTab === target;
        btn.classList.toggle("active", isActive);
        btn.setAttribute("aria-selected", isActive ? "true" : "false");
    });

    document.querySelectorAll(".owner-tab-panel").forEach(panel => {
        const isActive = panel.id === `owner-panel-${target}`;
        panel.classList.toggle("active", isActive);
        panel.hidden = !isActive;
        panel.setAttribute("aria-hidden", isActive ? "false" : "true");
    });

    // Persist the selected section so live dashboard refreshes can never
    // silently return the owner to Overview.
    try {
        history.replaceState(null, "", `#${target}`);
        sessionStorage.setItem("smartXeroxOwnerActiveTab", target);
    } catch (_) {}
}

function showOwnerTab(target) {
    applyOwnerTab(target);

    // The panel is already visible before any asynchronous work starts.
    // Reading messages must never control panel visibility.
    if (target === "notifications" && window.SmartXeroxQueue) {
        SmartXeroxQueue.markMessagesRead("owner")
            .then(() => loadOwnerMessages())
            .catch(error => console.warn("Unable to mark owner messages read:", error));
    }
}

function setupOwnerTabs() {
    document.querySelectorAll("[data-owner-tab]").forEach(button => {
        button.type = "button";
        button.setAttribute("role", "tab");
        if (button.dataset.ownerTabBound === "true") return;
        button.dataset.ownerTabBound = "true";

        button.addEventListener("click", function (event) {
            event.preventDefault();
            event.stopImmediatePropagation();
            showOwnerTab(this.dataset.ownerTab);
        }, true);
    });
}

function restoreOwnerTab() {
    let target = "overview";
    try {
        const hash = window.location.hash.replace(/^#/, "");
        const saved = sessionStorage.getItem("smartXeroxOwnerActiveTab");
        if (hash) target = hash;
        else if (saved) target = saved;
    } catch (_) {}
    applyOwnerTab(target);
}

document.addEventListener("DOMContentLoaded", function () {
    if (!document.getElementById("totalOrders") && !document.getElementById("ownerQueueList") && !document.getElementById("ownerOverviewQueueList") && !document.getElementById("queueList")) return;

    setupOwnerTabs();
    restoreOwnerTab();
    refreshOwnerDashboard();

    clearInterval(ownerRefreshTimer);
    ownerRefreshTimer = setInterval(refreshOwnerDashboard, 2000);

    window.addEventListener("smart-xerox-queue-updated", function () {
        refreshOwnerDashboard();
    });

    window.addEventListener("hashchange", function () {
        const target = window.location.hash.replace(/^#/, "");
        if (target) applyOwnerTab(target);
    });
});
