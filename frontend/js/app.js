/* ============================================================
   SMART XEROX - STUDENT MAIN APP.JS
   STUDENT VERSION

   FORGOT PASSWORD FLOW

   1. Enter USN + Email
   2. Send OTP
   3. Enter OTP
   4. Verify OTP
   5. Set New Password
   6. Reset Password

   IMPORTANT:
   - USN and Email are NOT cleared after Send OTP.
   - USN and Email remain visible after OTP verification.
   - OTP inputs remain visible after verification.
   - Password section remains visible.
   - Nothing is automatically erased during the flow.
============================================================ */


/* ============================================================
   GLOBAL VARIABLES
============================================================ */

let queue = [];
try {
    const cachedQueue = JSON.parse(localStorage.getItem("queue") || "[]");
    queue = Array.isArray(cachedQueue) ? cachedQueue : [];
} catch (error) {
    console.warn("Ignoring invalid queue cache.", error);
    localStorage.removeItem("queue");
}

let totalPDFPages = 0;

const API_BASE_URL =
    "http://127.0.0.1:5000";


/* ============================================================
   SAFE JSON RESPONSE
============================================================ */

async function getResponseData(response) {

    const text =
        await response.text();

    try {

        return JSON.parse(text);

    } catch (error) {

        console.error(
            "Server returned non-JSON response:",
            text
        );

        throw new Error(
            response.status === 404
                ? "API endpoint not found. Please check your backend routes."
                : "Server returned an invalid response."
        );
    }
}


/* ============================================================
   PDF PAGE COUNT
============================================================ */

function setupPDFPageCount() {

    const pdfFile =
        document.getElementById("pdfFile");

    if (!pdfFile) {
        return;
    }

    pdfFile.addEventListener(
        "change",
        function (e) {

            const file =
                e.target.files[0];

            if (!file) {
                return;
            }

            const reader =
                new FileReader();

            reader.onload =
                function () {

                    const typedarray =
                        new Uint8Array(
                            this.result
                        );

                    if (
                        typeof pdfjsLib ===
                        "undefined"
                    ) {

                        console.error(
                            "PDF.js library is not loaded."
                        );

                        return;
                    }

                    pdfjsLib
                        .getDocument(typedarray)
                        .promise
                        .then(
                            function (pdf) {

                                totalPDFPages =
                                    pdf.numPages;

                                const totalPagesElement =
                                    document.getElementById(
                                        "totalPages"
                                    );

                                if (
                                    totalPagesElement
                                ) {

                                    totalPagesElement.innerText =
                                        totalPDFPages;
                                }
                            }
                        )
                        .catch(
                            function (error) {

                                console.error(
                                    "PDF reading error:",
                                    error
                                );
                            }
                        );
                };

            reader.readAsArrayBuffer(file);
        }
    );
}


/* ============================================================
   PRINT TYPE TOGGLE
============================================================ */

function toggleMixed() {

    const type =
        document.getElementById(
            "printType"
        )?.value;

    const section =
        document.getElementById(
            "mixedSection"
        );

    if (!section) {
        return;
    }

    if (type === "mixed") {

        section.style.display =
            "block";

    } else {

        section.style.display =
            "none";
    }
}


/* ============================================================
   COST CALCULATION
============================================================ */

function calculateCost() {

    const fromElement =
        document.getElementById(
            "fromPage"
        );

    const toElement =
        document.getElementById(
            "toPage"
        );

    const copiesElement =
        document.getElementById(
            "copies"
        );

    const typeElement =
        document.getElementById(
            "printType"
        );

    const instructionsElement =
        document.getElementById(
            "instructions"
        );

    if (
        !fromElement ||
        !toElement ||
        !copiesElement ||
        !typeElement ||
        !instructionsElement
    ) {

        return 0;
    }

    const from =
        parseInt(
            fromElement.value
        );

    const to =
        parseInt(
            toElement.value
        );

    const copies =
        parseInt(
            copiesElement.value
        ) || 1;

    const type =
        typeElement.value;

    const instructions =
        instructionsElement.value.toLowerCase();

    if (
        isNaN(from) ||
        isNaN(to) ||
        to < from
    ) {

        return 0;
    }

    const pages =
        to - from + 1;

    let cost = 0;
    let bindingCost = 0;
    let colorCost = 0;


    /* --------------------------------------------------------
       PRINT COST
    -------------------------------------------------------- */

    if (type === "bw") {

        cost =
            pages * 2 * copies;

    }

    else if (type === "color") {

        cost =
            pages * 10 * copies;

    }

    else if (type === "mixed") {

        const colorPagesElement =
            document.getElementById(
                "colorPages"
            );

        const colorInput =
            colorPagesElement
                ? colorPagesElement.value
                : "";

        const colorPages =
            colorInput
                .split(",")
                .filter(
                    x =>
                        x.trim() !== ""
                );

        const colorCount =
            colorPages.length;

        colorCost =
            colorCount *
            10 *
            copies;

        const bwCount =
            Math.max(
                0,
                pages - colorCount
            );

        const bwCost =
            bwCount *
            2 *
            copies;

        cost =
            colorCost +
            bwCost;
    }


    /* --------------------------------------------------------
       BINDING
    -------------------------------------------------------- */

    if (
        instructions.includes("binding") &&
        !instructions.includes("no binding") &&
        !instructions.includes("without binding")
    ) {

        bindingCost = 20;
    }


    const totalCost =
        cost + bindingCost;


    /* --------------------------------------------------------
       DISPLAY COST
    -------------------------------------------------------- */

    let output = "";

    if (type === "mixed") {

        output +=
            "Color Cost: ₹" +
            colorCost +
            "<br>";
    }

    if (bindingCost > 0) {

        output +=
            "Binding Cost: ₹" +
            bindingCost +
            "<br>";
    }

    output +=
        "Total Cost: ₹" +
        totalCost;


    const costDisplay =
        document.getElementById(
            "costDisplay"
        );

    if (costDisplay) {

        costDisplay.innerHTML =
            output;
    }

    return totalCost;
}


/* ============================================================
   ORDER SUMMARY
============================================================ */

function showSummary() {

    const fileElement =
        document.getElementById(
            "pdfFile"
        );

    const fromElement =
        document.getElementById(
            "fromPage"
        );

    const toElement =
        document.getElementById(
            "toPage"
        );

    const copiesElement =
        document.getElementById(
            "copies"
        );

    if (
        !fileElement ||
        !fromElement ||
        !toElement ||
        !copiesElement
    ) {

        return;
    }

    const file =
        fileElement.files[0];

    const from =
        fromElement.value;

    const to =
        toElement.value;

    const copies =
        copiesElement.value;

    const errorMsg =
        document.getElementById(
            "errorMsg"
        );

    if (
        !file ||
        from === "" ||
        to === "" ||
        copies === ""
    ) {

        if (errorMsg) {

            errorMsg.innerText =
                "Please fill all details before viewing summary";
        }

        return;
    }

    if (errorMsg) {

        errorMsg.innerText =
            "";
    }

    const type =
        document.getElementById(
            "printType"
        )?.value || "";

    const colorPages =
        document.getElementById(
            "colorPages"
        )?.value || "";

    const instructions =
        document.getElementById(
            "instructions"
        )?.value || "";

    const cost =
        calculateCost();


    const summary = `
        <h3>Order Summary</h3>
        Pages: ${from} - ${to} <br>
        Copies: ${copies} <br>
        Print Type: ${type} <br>
        Color Pages: ${colorPages} <br>
        Instructions: ${instructions} <br>
        Total Cost: ₹${cost}
    `;


    const summaryElement =
        document.getElementById(
            "summary"
        );

    if (summaryElement) {

        summaryElement.innerHTML =
            summary;
    }
}


/* ============================================================
   TOKEN + ADD TO QUEUE
============================================================ */

function showPersistentOrderConfirmation(order) {
    let modal = document.getElementById("studentOrderConfirmationModal");
    if (!modal) {
        modal = document.createElement("div");
        modal.id = "studentOrderConfirmationModal";
        modal.className = "student-confirm-modal";
        document.body.appendChild(modal);
    }
    modal.innerHTML = `
      <div class="student-confirm-card" role="dialog" aria-modal="true" aria-labelledby="studentConfirmTitle">
        <button type="button" class="student-confirm-close" onclick="closeOrderConfirmation()" aria-label="Close">×</button>
        <div class="student-confirm-check">✓</div>
        <p class="student-confirm-eyebrow">SMART XEROX</p>
        <h2 id="studentConfirmTitle">Order Confirmed Successfully</h2>
        <p class="student-confirm-subtitle">Your Xerox order has been added to the owner's queue.</p>
        <div class="student-confirm-token">Token #${Number(order.token)}</div>
        <div class="student-confirm-status">WAITING</div>
        <div class="student-confirm-info">
          <div><span>Document</span><strong>${String(order.documentName || "PDF").replace(/[<>&"]/g, "")}</strong></div>
          <div><span>Cost</span><strong>₹${Number(order.cost).toFixed(2)}</strong></div>
        </div>
        <p class="student-confirm-note">Your order will remain <strong>WAITING</strong> until the owner starts printing it.</p>
        <div class="student-confirm-actions">
          <button type="button" class="button-primary" onclick="window.location.href='dashboard.html'">My Dashboard</button>
          <button type="button" class="button-secondary" onclick="window.location.href='queue.html'">View Queue</button>
        </div>
        <button type="button" class="student-confirm-continue" onclick="closeOrderConfirmation()">Continue on Upload Page</button>
      </div>`;
    // Keep the confirmation visible until the student explicitly chooses an action.
    // Do not use a transient toast or auto-close timer.
    try {
        sessionStorage.setItem("smartXeroxPendingConfirmation", JSON.stringify({
            orderId: order.id,
            token: order.token,
            createdAt: Date.now()
        }));
    } catch (_) {}
    modal.style.display = "flex";
    modal.style.opacity = "1";
    modal.style.visibility = "visible";
    modal.setAttribute("aria-hidden", "false");
    requestAnimationFrame(() => modal.classList.add("open"));
}
function closeOrderConfirmation() {
    const modal = document.getElementById("studentOrderConfirmationModal");
    if (modal) {
        modal.classList.remove("open");
        modal.style.opacity = "0";
        modal.style.visibility = "hidden";
        modal.style.display = "none";
        modal.setAttribute("aria-hidden", "true");
    }
    try { sessionStorage.removeItem("smartXeroxPendingConfirmation"); } catch (_) {}
}
async function addToQueue() {
    const file = document.getElementById("pdfFile")?.files[0];
    const from = parseInt(document.getElementById("fromPage")?.value, 10);
    const to = parseInt(document.getElementById("toPage")?.value, 10);
    const copies = Math.max(1, parseInt(document.getElementById("copies")?.value, 10) || 1);
    const type = document.getElementById("printType")?.value || "bw";
    const instructions = document.getElementById("instructions")?.value || "";
    const errorMsg = document.getElementById("errorMsg");

    if (!file || !Number.isInteger(from) || !Number.isInteger(to) || to < from || !copies) {
        if (errorMsg) errorMsg.innerText = "Please fill all details correctly before confirming the order.";
        return;
    }

    // The existing project stores the PDF as a data URL in the order.
    // Base64 increases the payload size by roughly one third, so reject
    // documents that cannot safely fit through the configured JSON limit.
    const MAX_PDF_BYTES = 200 * 1024 * 1024;
    if (file.size > MAX_PDF_BYTES) {
        if (errorMsg) errorMsg.innerText =
            "This PDF is too large for the current upload system. Please use a PDF smaller than 200 MB.";
        return;
    }
    if (totalPDFPages && (from < 1 || to > totalPDFPages)) {
        if (errorMsg) errorMsg.innerText = `Page range must be between 1 and ${totalPDFPages}.`;
        return;
    }

    const session = (() => {
        try { return JSON.parse(localStorage.getItem("studentSession") || "null"); } catch (_) { return null; }
    })();
    if (!session || !session.usn) {
        if (errorMsg) errorMsg.innerText = "Please login before placing an order.";
        return;
    }

    const colorPages = type === "mixed"
        ? (document.getElementById("colorPages")?.value || "")
            .split(",").map(x => parseInt(x.trim(), 10))
            .filter(n => Number.isInteger(n) && n >= from && n <= to)
        : [];

    const uniqueColorPages = [...new Set(colorPages)];
    const binding = /(^|\s)binding(\s|$)/i.test(instructions) &&
        !/no binding|without binding/i.test(instructions);

    const cost = Number(calculateCost());
    if (!Number.isFinite(cost) || cost < 0) {
        if (errorMsg) errorMsg.innerText = "Unable to calculate a valid cost.";
        return;
    }

    const confirmButton = document.querySelector('button[onclick="addToQueue()"]');
    if (confirmButton) { confirmButton.disabled = true; confirmButton.textContent = "Confirming Order..."; }

    try {
        const order = await SmartXeroxQueue.createOrderWithFile({
            studentName: session.name || "Student",
            usn: session.usn,
            email: session.email || "",
            documentName: file.name,
            printType: type,
            colorPages: uniqueColorPages,
            pageStart: from,
            pageEnd: to,
            copies,
            binding,
            instructions,
            cost,
            status: "WAITING",
            collectionStatus: "NOT_COLLECTED",
            orderDate: SmartXeroxQueue.localDateKey(),
            createdAt: Date.now()
        }, file);

        localStorage.setItem("studentLastToken", String(order.token));
        localStorage.setItem("studentLastOrderId", order.id);
        SmartXeroxQueue.broadcast();

        showPersistentOrderConfirmation(order);
        if (errorMsg) errorMsg.innerText = "";
    } catch (error) {
        console.error("Order creation error:", error);
        if (errorMsg) errorMsg.innerText = error.message || "Unable to place order.";
    } finally {
        const button = document.querySelector('button[onclick="addToQueue()"]');
        if (button) { button.disabled = false; button.textContent = "Confirm Order"; }
    }
}

async function loadQueue() {
    const list = document.getElementById("queueList");
    if (!list || !window.SmartXeroxQueue) return;

    const today = SmartXeroxQueue.localDateKey();
    const orders = (await SmartXeroxQueue.getOrders(today))
        .filter(o => o.orderDate === today)
        .sort((a, b) => a.token - b.token);

    let session = null;
    try { session = JSON.parse(localStorage.getItem("studentSession") || "null"); } catch (_) {}

    const myToken = Number(localStorage.getItem("studentLastToken"));
    const myOrder = orders.find(o =>
        (session?.usn && o.usn === session.usn && o.token === myToken) ||
        (session?.usn && o.usn === session.usn && o.id === localStorage.getItem("studentLastOrderId"))
    );

    list.innerHTML = "";
    if (!orders.length) {
        list.innerHTML = "<li>No orders in today's queue.</li>";
    } else {
        orders.forEach(job => {
            const li = document.createElement("li");
            const statusText = job.status;
            li.className = job.token === myOrder?.token ? "current-student-order" : "";
            li.innerHTML = `<strong>Token #${job.token}</strong> — Cost: ₹${Number(job.cost).toFixed(2)} — <span class="status-badge status-${statusText.toLowerCase()}">${statusText}</span>`;
            list.appendChild(li);
        });
    }

    const waitBox = document.getElementById("waitTime");
    if (waitBox) {
        if (!myOrder) {
            waitBox.innerHTML = "Login and place an order to track your queue position.";
        } else {
            const before = orders.filter(o =>
                o.token < myOrder.token && o.status !== "COMPLETED" && o.status !== "CANCELLED"
            ).length;
            const active = orders.find(o => o.status === "PRINTING");
            const message =
                myOrder.status === "PRINTING" ? "Your Xerox is currently being printed." :
                myOrder.status === "COMPLETED" ? "Your Xerox is ready for collection." :
                `Waiting. ${before} order${before === 1 ? "" : "s"} before you.`;
            const next = active ? `Next: Token #${active.token} is currently printing.` : "";
            waitBox.innerHTML = `<strong>Your Token: #${myOrder.token}</strong><br>Status: <strong>${myOrder.status}</strong><br>${message}<br>${next}<br>Estimated Waiting Time: ${before * 2} minutes`;
        }
    }
}

/* ============================================================
   STUDENT LOGIN
============================================================ */

async function loginUser() {

    const usnElement =
        document.getElementById(
            "usn"
        );

    const passwordElement =
        document.getElementById(
            "password"
        );

    if (
        !usnElement ||
        !passwordElement
    ) {

        return;
    }


    const usn =
        usnElement.value.trim();

    const password =
        passwordElement.value;


    if (
        usn === "" ||
        password === ""
    ) {

        alert(
            "Please enter USN and Password"
        );

        return;
    }


    try {

        const response =
            await fetch(
                API_BASE_URL +
                "/api/order/login",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({
                            usn: usn,
                            password:
                                password
                        })
                }
            );


        const data =
            await getResponseData(
                response
            );


        if (response.ok) {
            localStorage.setItem("studentSession", JSON.stringify({
                name: data.user?.name || "",
                usn: data.user?.usn || usn,
                email: data.user?.email || ""
            }));
            alert("Login Successful");
            window.location.href = "upload.html";
        }

        else {

            alert(
                data.message ||
                "Login failed"
            );
        }

    }

    catch (error) {

        console.error(
            "Login error:",
            error
        );


        alert(
            error.message ||
            "Server error. Please make sure backend is running on port 5000."
        );
    }
}


/* ============================================================
   STUDENT REGISTER
============================================================ */

async function registerUser() {

    const nameElement =
        document.getElementById(
            "name"
        );

    const usnElement =
        document.getElementById(
            "regusn"
        );

    const emailElement =
        document.getElementById(
            "regemail"
        );

    const passwordElement =
        document.getElementById(
            "regpassword"
        );


    if (
        !nameElement ||
        !usnElement ||
        !emailElement ||
        !passwordElement
    ) {

        return;
    }


    const name =
        nameElement.value.trim();

    const usn =
        usnElement.value.trim();

    const email =
        emailElement.value.trim();

    const password =
        passwordElement.value;


    if (
        name === "" ||
        usn === "" ||
        email === "" ||
        password === ""
    ) {

        alert(
            "Please fill all fields"
        );

        return;
    }


    if (!email.includes("@")) {

        alert(
            "Please enter a valid email address"
        );

        return;
    }


    try {

        const response =
            await fetch(
                API_BASE_URL +
                "/api/order/register",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({

                            name: name,

                            usn: usn,

                            email: email,

                            password:
                                password
                        })
                }
            );


        const data =
            await getResponseData(
                response
            );


        if (response.ok) {

            alert(
                "Registration Successful! Please login."
            );


            window.location.href =
                "login.html";

        }

        else {

            alert(
                data.message ||
                "Registration failed"
            );
        }

    }

    catch (error) {

        console.error(
            "Registration error:",
            error
        );


        alert(
            error.message ||
            "Server error during registration."
        );
    }
}


/* ============================================================
   FORGOT PASSWORD
============================================================ */


/* ============================================================
   GET ENTERED OTP
============================================================ */

function getEnteredOTP() {

    const digit1 =
        document.getElementById(
            "otpDigit1"
        )?.value || "";

    const digit2 =
        document.getElementById(
            "otpDigit2"
        )?.value || "";

    const digit3 =
        document.getElementById(
            "otpDigit3"
        )?.value || "";

    const digit4 =
        document.getElementById(
            "otpDigit4"
        )?.value || "";


    return (
        digit1.trim() +
        digit2.trim() +
        digit3.trim() +
        digit4.trim()
    );
}


/* ============================================================
   ENABLE / DISABLE OTP INPUTS
============================================================ */


function setOTPInputsDisabled(disabled) {

    const otpInputs = document.querySelectorAll(".otp-input");

    otpInputs.forEach(function (input) {

        input.disabled = disabled;

        input.readOnly = disabled;

    });

}

/* ============================================================
   SHOW OTP SECTION
============================================================ */

function showOTPSection() {

    const otpSection =
        document.getElementById(
            "otpSection"
        );

    if (!otpSection) {

        console.error(
            "#otpSection not found."
        );

        return false;
    }


    otpSection.style.display =
        "block";

    // Use display/hidden for this step. Hiding the parent with
    // visibility:hidden also hides its OTP controls through inheritance.
    otpSection.hidden = false;

    otpSection.style.removeProperty("visibility");
    otpSection.style.removeProperty("opacity");
    otpSection.style.removeProperty("pointer-events");


    return true;
}


/* ============================================================
   SHOW PASSWORD SECTION
============================================================ */

function showPasswordSection() {

    const passwordSection =
        document.getElementById(
            "passwordSection"
        );

    if (!passwordSection) {

        console.error(
            "#passwordSection not found."
        );

        return false;
    }


    passwordSection.style.display =
        "block";

    passwordSection.hidden = false;

    passwordSection.style.removeProperty("visibility");
    passwordSection.style.removeProperty("opacity");
    passwordSection.style.removeProperty("pointer-events");


    return true;
}


/* ============================================================
   ENABLE PASSWORD RESET
============================================================ */

function enablePasswordReset() {

    const newPassword =
        document.getElementById(
            "newpassword"
        );

    const confirmPassword =
        document.getElementById(
            "confirmPassword"
        );

    const resetButton =
        document.getElementById(
            "resetPasswordBtn"
        );


    if (newPassword) {

        newPassword.disabled =
            false;

        newPassword.readOnly =
            false;
    }


    if (confirmPassword) {

        confirmPassword.disabled =
            false;

        confirmPassword.readOnly =
            false;
    }


    if (resetButton) {

        resetButton.disabled =
            false;
    }
}


/* ============================================================
   RESTORE USN / EMAIL

   IMPORTANT:
   This restores the values from localStorage.

   Therefore:
   Send OTP
       ↓
   Page remains same
       ↓
   USN + Email remain

============================================================ */

function restoreForgotPasswordState() {

    const usnInput =
        document.getElementById(
            "fusn"
        );

    const emailInput =
        document.getElementById(
            "femail"
        );


    if (!usnInput && !emailInput) {
        return;
    }


    const savedUSN =
        localStorage.getItem(
            "resetUSN"
        );

    const savedEmail =
        localStorage.getItem(
            "resetEmail"
        );


    if (
        usnInput &&
        savedUSN
    ) {

        usnInput.value =
            savedUSN;
    }


    if (
        emailInput &&
        savedEmail
    ) {

        emailInput.value =
            savedEmail;
    }
}

function restoreForgotPasswordOTP() {

    const savedOTP =
        localStorage.getItem("resetOTP");

    if (!savedOTP || savedOTP.length !== 4) {
        return;
    }

    const digit1 =
        document.getElementById("otpDigit1");

    const digit2 =
        document.getElementById("otpDigit2");

    const digit3 =
        document.getElementById("otpDigit3");

    const digit4 =
        document.getElementById("otpDigit4");


    if (digit1)
        digit1.value = savedOTP.charAt(0);

    if (digit2)
        digit2.value = savedOTP.charAt(1);

    if (digit3)
        digit3.value = savedOTP.charAt(2);

    if (digit4)
        digit4.value = savedOTP.charAt(3);


    console.log(
        "OTP RESTORED FROM LOCAL STORAGE:",
        savedOTP
    );
}

/* ============================================================
   RESEND OTP

   IMPORTANT:
   Resend uses the SAME USN + EMAIL.
   It does not erase anything.
============================================================ */

async function resendOTP() {

    const usnInput =
        document.getElementById(
            "fusn"
        );

    const emailInput =
        document.getElementById(
            "femail"
        );


    if (!usnInput || !emailInput) {

        alert(
            "USN or Email field not found."
        );

        return;
    }


    const savedUSN =
        localStorage.getItem(
            "resetUSN"
        );

    const savedEmail =
        localStorage.getItem(
            "resetEmail"
        );


    if (savedUSN) {

        usnInput.value =
            savedUSN;
    }

    if (savedEmail) {

        emailInput.value =
            savedEmail;
    }


    await sendOTP();
}


/* ============================================================
   STUDENT SEND OTP
============================================================ */

async function sendOTP(event) {

    if (event) {
        event.preventDefault();
    }


    console.log(
        "================================="
    );

    console.log(
        "STUDENT SEND OTP STARTED"
    );

    console.log(
        "================================="
    );


    const usnInput =
        document.getElementById(
            "fusn"
        );

    const emailInput =
        document.getElementById(
            "femail"
        );

    const sendButton =
        document.getElementById(
            "sendOTPBtn"
        );

    const otpSection =
        document.getElementById(
            "otpSection"
        );

    const otpStatus =
        document.getElementById(
            "otpStatusMessage"
        );

    const forgotStatus =
        document.getElementById(
            "forgotStatusMessage"
        );


    if (
        !usnInput ||
        !emailInput
    ) {

        alert(
            "USN or Email field not found."
        );

        return;
    }


    /* --------------------------------------------------------
       READ CURRENT VALUES
    -------------------------------------------------------- */

    const usn =
        usnInput.value.trim();

    const email =
        emailInput.value.trim();


    if (
        usn === "" ||
        email === ""
    ) {

        alert(
            "Please enter your USN and Email."
        );

        return;
    }


    if (!email.includes("@")) {

        alert(
            "Please enter a valid email address."
        );

        return;
    }


    /* --------------------------------------------------------
       SAVE USN + EMAIL

       IMPORTANT:
       These values are saved BEFORE API request.

       So they will not disappear.
    -------------------------------------------------------- */

    localStorage.setItem(
        "resetUSN",
        usn
    );

    localStorage.setItem(
        "resetEmail",
        email
    );


    console.log(
        "Saved USN:",
        usn
    );

    console.log(
        "Saved Email:",
        email
    );


    /* --------------------------------------------------------
       DISABLE ONLY SEND BUTTON TEMPORARILY
    -------------------------------------------------------- */

    if (sendButton) {

        sendButton.disabled =
            true;

        sendButton.innerText =
            "Sending OTP...";
    }


    if (forgotStatus) {

        forgotStatus.style.display =
            "block";

        forgotStatus.className =
            "status-box";

        forgotStatus.innerText =
            "Sending OTP...";
    }


    try {

        const response =
            await fetch(
                API_BASE_URL +
                "/api/order/forgot",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({

                            usn: usn,

                            email: email
                        })
                }
            );


        const data =
            await getResponseData(
                response
            );


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Unable to send OTP."
            );
        }


        /* ----------------------------------------------------
           RESTORE VALUES AFTER API RESPONSE

           THIS IS IMPORTANT.

           Even after the fetch completes,
           we explicitly put the saved values
           back into the inputs.

           Nothing gets erased.
        ---------------------------------------------------- */

        usnInput.value =
            localStorage.getItem(
                "resetUSN"
            ) || usn;

        emailInput.value =
            localStorage.getItem(
                "resetEmail"
            ) || email;


        console.log(
            "USN after Send OTP:",
            usnInput.value
        );

        console.log(
            "Email after Send OTP:",
            emailInput.value
        );


        /* ----------------------------------------------------
           SUCCESS MESSAGE
        ---------------------------------------------------- */

        if (forgotStatus) {

            forgotStatus.style.display =
                "block";

            forgotStatus.className =
                "status-box success";

            forgotStatus.innerText =
                "OTP sent successfully. Please check your email.";
        }


        if (otpStatus) {

            otpStatus.style.display =
                "block";

            otpStatus.className =
                "status-box success";

            otpStatus.innerText =
                "OTP sent successfully. Please enter the 4-digit OTP.";
        }


        /* ----------------------------------------------------
           SHOW OTP SECTION AFTER SEND OTP SUCCEEDS
        ---------------------------------------------------- */

        showOTPSection();


        /* ----------------------------------------------------
           KEEP OTP INPUTS ENABLED
        ---------------------------------------------------- */

        setOTPInputsDisabled(false);


        /* ----------------------------------------------------
           ENABLE SEND BUTTON AGAIN
        ---------------------------------------------------- */

        if (sendButton) {

            sendButton.disabled =
                false;

            sendButton.innerText =
                "Send OTP";
        }


        alert(
            "OTP sent successfully! Please check your email."
        );


        /* ----------------------------------------------------
           SCROLL TO OTP
        ---------------------------------------------------- */

        if (otpSection) {

            setTimeout(
                function () {

                    otpSection.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });

                },
                200
            );
        }

    }

    catch (error) {

        console.error(
            "SEND OTP ERROR:",
            error
        );


        /* ----------------------------------------------------
           RESTORE USN + EMAIL EVEN IF API FAILS
        ---------------------------------------------------- */

        usnInput.value =
            localStorage.getItem(
                "resetUSN"
            ) || usn;

        emailInput.value =
            localStorage.getItem(
                "resetEmail"
            ) || email;


        if (sendButton) {

            sendButton.disabled =
                false;

            sendButton.innerText =
                "Send OTP";
        }


        if (forgotStatus) {

            forgotStatus.style.display =
                "block";

            forgotStatus.className =
                "status-box error";

            forgotStatus.innerText =
                error.message ||
                "Unable to send OTP.";
        }


        alert(
            "Unable to send OTP: " +
            error.message
        );
    }
}

/* ============================================================
   STUDENT VERIFY OTP

   IMPORTANT:
   - OTP is NEVER cleared after clicking Verify OTP.
   - OTP remains visible after successful verification.
   - OTP remains visible if verification fails.
   - OTP remains visible if server/network error occurs.
   - OTP is cleared ONLY after password reset succeeds.
============================================================ */

/* ============================================================
   STUDENT VERIFY OTP

   IMPORTANT:
   - OTP is NEVER cleared after verification.
   - OTP is saved in localStorage.
   - OTP remains visible after successful verification.
   - OTP remains visible until password reset succeeds.
============================================================ */

async function verifyOTP(event) {

    if (event) {
        event.preventDefault();
    }

    console.log("=================================");
    console.log("STUDENT VERIFY OTP STARTED");
    console.log("=================================");

    const digit1 = document.getElementById("otpDigit1");
    const digit2 = document.getElementById("otpDigit2");
    const digit3 = document.getElementById("otpDigit3");
    const digit4 = document.getElementById("otpDigit4");

    const verifyButton =
        document.getElementById("verifyOTPBtn");

    const statusMessage =
        document.getElementById("otpStatusMessage");


    /* --------------------------------------------------------
       READ OTP
    -------------------------------------------------------- */

    const otp =
        (digit1?.value || "") +
        (digit2?.value || "") +
        (digit3?.value || "") +
        (digit4?.value || "");


    console.log("OTP BEFORE VERIFICATION:", otp);


    /* --------------------------------------------------------
       VALIDATE OTP
    -------------------------------------------------------- */

    if (otp.length !== 4) {

        if (statusMessage) {

            statusMessage.style.display = "block";

            statusMessage.className =
                "status-box error";

            statusMessage.textContent =
                "Please enter the complete 4-digit OTP.";
        }

        return;
    }


    /* --------------------------------------------------------
       SAVE OTP IMMEDIATELY
       
       This is the important part.
    -------------------------------------------------------- */

    localStorage.setItem(
        "resetOTP",
        otp
    );


    console.log(
        "OTP SAVED TO LOCAL STORAGE:",
        localStorage.getItem("resetOTP")
    );


    /* --------------------------------------------------------
       GET USN + EMAIL
    -------------------------------------------------------- */

    const usnElement =
        document.getElementById("fusn");

    const emailElement =
        document.getElementById("femail");


    const usn =
        usnElement
            ? usnElement.value.trim()
            : localStorage.getItem("resetUSN") || "";


    const email =
        emailElement
            ? emailElement.value.trim()
            : localStorage.getItem("resetEmail") || "";


    if (!usn || !email) {

        if (statusMessage) {

            statusMessage.style.display = "block";

            statusMessage.className =
                "status-box error";

            statusMessage.textContent =
                "USN and email are required.";
        }

        return;
    }


    /* --------------------------------------------------------
       SAVE USN + EMAIL
    -------------------------------------------------------- */

    localStorage.setItem(
        "resetUSN",
        usn
    );

    localStorage.setItem(
        "resetEmail",
        email
    );


    /* --------------------------------------------------------
       DISABLE VERIFY BUTTON ONLY
    -------------------------------------------------------- */

    if (verifyButton) {

        verifyButton.disabled = true;

        verifyButton.textContent =
            "Verifying...";
    }


    try {

        const response =
            await fetch(
                API_BASE_URL +
                "/api/order/verify-otp",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body: JSON.stringify({

                        usn: usn,

                        email: email,

                        otp: otp

                    })
                }
            );


        console.log(
            "VERIFY OTP HTTP STATUS:",
            response.status
        );


        const data =
            await getResponseData(response);


        console.log(
            "VERIFY OTP RESPONSE:",
            data
        );


        /* ====================================================
           SUCCESS
        ==================================================== */

        if (
            response.ok &&
            data.success
        ) {

            console.log(
                "OTP VERIFIED SUCCESSFULLY"
            );


            /* ------------------------------------------------
               RESTORE OTP IMMEDIATELY
               
               NEVER leave the fields empty.
            ------------------------------------------------ */

            const savedOTP =
                localStorage.getItem(
                    "resetOTP"
                ) || otp;


            if (digit1)
                digit1.value = savedOTP.charAt(0);

            if (digit2)
                digit2.value = savedOTP.charAt(1);

            if (digit3)
                digit3.value = savedOTP.charAt(2);

            if (digit4)
                digit4.value = savedOTP.charAt(3);


            console.log(
                "OTP RESTORED AFTER VERIFICATION:",
                savedOTP
            );


            /* ------------------------------------------------
               MARK OTP AS VERIFIED
            ------------------------------------------------ */

            window.studentOTPVerified =
                true;

            window.studentVerifiedUSN =
                usn;

            window.studentVerifiedEmail =
                email;


            localStorage.setItem(
                "studentOTPVerified",
                "true"
            );


            /* ------------------------------------------------
               MAKE OTP READ ONLY
               
               READONLY DOES NOT ERASE VALUE.
            ------------------------------------------------ */

            if (digit1)
                digit1.readOnly = true;

            if (digit2)
                digit2.readOnly = true;

            if (digit3)
                digit3.readOnly = true;

            if (digit4)
                digit4.readOnly = true;


            if (digit1)
                digit1.disabled = false;

            if (digit2)
                digit2.disabled = false;

            if (digit3)
                digit3.disabled = false;

            if (digit4)
                digit4.disabled = false;


            /* ------------------------------------------------
               SUCCESS MESSAGE
            ------------------------------------------------ */

            if (statusMessage) {

                statusMessage.style.display =
                    "block";

                statusMessage.className =
                    "status-box success";

                statusMessage.textContent =
                    data.message ||
                    "OTP verified successfully.";
            }


            /* ------------------------------------------------
               KEEP PASSWORD SECTION VISIBLE
            ------------------------------------------------ */

            const passwordSection =
                document.getElementById(
                    "passwordSection"
                );


            if (passwordSection) {

                showPasswordSection();
            }


            /* ------------------------------------------------
               ENABLE PASSWORD FIELDS
            ------------------------------------------------ */

            enablePasswordReset();


            /* ------------------------------------------------
               CHANGE VERIFY BUTTON
            ------------------------------------------------ */

            if (verifyButton) {

                verifyButton.disabled =
                    true;

                verifyButton.textContent =
                    "OTP Verified";
            }


            /* =================================================
               EXTRA SAFETY CHECK

               After a short delay, put OTP back again.

               This protects against another script accidentally
               clearing the inputs.
            ================================================= */

            setTimeout(function () {

                const savedOTP =
                    localStorage.getItem(
                        "resetOTP"
                    );


                if (
                    savedOTP &&
                    savedOTP.length === 4
                ) {

                    if (digit1)
                        digit1.value =
                            savedOTP.charAt(0);

                    if (digit2)
                        digit2.value =
                            savedOTP.charAt(1);

                    if (digit3)
                        digit3.value =
                            savedOTP.charAt(2);

                    if (digit4)
                        digit4.value =
                            savedOTP.charAt(3);


                    console.log(
                        "OTP FINAL RESTORE:",
                        savedOTP
                    );
                }

            }, 100);


            return;
        }


        /* ====================================================
           WRONG OTP
        ==================================================== */

        console.log(
            "OTP VERIFICATION FAILED"
        );


        /* ----------------------------------------------------
           RESTORE OTP EVEN WHEN WRONG
        ---------------------------------------------------- */

        if (digit1)
            digit1.value = otp.charAt(0);

        if (digit2)
            digit2.value = otp.charAt(1);

        if (digit3)
            digit3.value = otp.charAt(2);

        if (digit4)
            digit4.value = otp.charAt(3);


        if (statusMessage) {

            statusMessage.style.display =
                "block";

            statusMessage.className =
                "status-box error";

            statusMessage.textContent =
                data.message ||
                "Invalid OTP. Please try again.";
        }


        if (verifyButton) {

            verifyButton.disabled =
                false;

            verifyButton.textContent =
                "Verify OTP";
        }

    }


    catch (error) {

        console.error(
            "VERIFY OTP ERROR:",
            error
        );


        /* ----------------------------------------------------
           RESTORE OTP IF SERVER ERROR OCCURS
        ---------------------------------------------------- */

        if (digit1)
            digit1.value = otp.charAt(0);

        if (digit2)
            digit2.value = otp.charAt(1);

        if (digit3)
            digit3.value = otp.charAt(2);

        if (digit4)
            digit4.value = otp.charAt(3);


        if (statusMessage) {

            statusMessage.style.display =
                "block";

            statusMessage.className =
                "status-box error";

            statusMessage.textContent =
                "Unable to verify OTP. Please try again.";
        }


        if (verifyButton) {

            verifyButton.disabled =
                false;

            verifyButton.textContent =
                "Verify OTP";
        }
    }
}

/* ============================================================
   STUDENT RESET PASSWORD
============================================================ */

async function resetPassword() {

    console.log(
        "================================="
    );

    console.log(
        "STUDENT RESET PASSWORD STARTED"
    );

    console.log(
        "================================="
    );


    const newPasswordElement =
        document.getElementById(
            "newpassword"
        );

    const confirmPasswordElement =
        document.getElementById(
            "confirmPassword"
        );

    const resetButton =
        document.getElementById(
            "resetPasswordBtn"
        );


    if (
        !newPasswordElement ||
        !confirmPasswordElement
    ) {

        alert(
            "Password fields not found."
        );

        return;
    }


    const newPassword =
        newPasswordElement.value;

    const confirmPassword =
        confirmPasswordElement.value;


    /* --------------------------------------------------------
       VALIDATION
    -------------------------------------------------------- */

    if (
        newPassword === "" ||
        confirmPassword === ""
    ) {

        alert(
            "Please enter and confirm your new password."
        );

        return;
    }


    if (
        newPassword.length < 6
    ) {

        alert(
            "Password must contain at least 6 characters."
        );

        return;
    }


    if (
        newPassword !==
        confirmPassword
    ) {

        alert(
            "Passwords do not match. Please try again."
        );

        return;
    }


    const usn =
        document.getElementById(
            "fusn"
        )?.value.trim() ||
        localStorage.getItem(
            "resetUSN"
        );


    if (!usn) {

        alert(
            "USN not found. Please start the password reset process again."
        );

        return;
    }


    if (resetButton) {

        resetButton.disabled =
            true;

        resetButton.innerText =
            "Resetting...";
    }


    try {

        const response =
            await fetch(
                API_BASE_URL +
                "/api/order/reset-password",
                {

                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify({

                            usn: usn,

                            newPassword:
                                newPassword
                        })
                }
            );


        const data =
            await getResponseData(
                response
            );


        if (!response.ok) {

            throw new Error(
                data.message ||
                "Password reset failed."
            );
        }


        /* ----------------------------------------------------
           PASSWORD RESET SUCCESSFUL
        ---------------------------------------------------- */

        showToast(
            "Password reset successful! You can now login with your new password.",
            "success"
        );


        alert(
            "Password reset successful! Please login using your new password."
        );


        /* ----------------------------------------------------
           CLEAR RECOVERY DATA ONLY AFTER SUCCESS

           IMPORTANT:
           We do NOT clear these values before this point.
        ---------------------------------------------------- */

        localStorage.removeItem(
            "resetUSN"
        );

        localStorage.removeItem(
            "resetEmail"
        );

        localStorage.removeItem(
            "resetOTP"
        );


        setTimeout(
            function () {

                window.location.href =
                    "login.html";

            },
            1500
        );

    }

    catch (error) {

        console.error(
            "RESET PASSWORD ERROR:",
            error
        );


        alert(
            error.message ||
            "Unable to reset password."
        );


        if (resetButton) {

            resetButton.disabled =
                false;

            resetButton.innerText =
                "Reset Password";
        }
    }
}


/* ============================================================
   TOAST MESSAGE
============================================================ */

function showToast(
    message,
    type
) {

    const toast =
        document.getElementById(
            "toastMessage"
        );


    if (!toast) {
        return;
    }


    toast.innerText =
        message;


    toast.className =
        "toast-message " +
        type;


    toast.style.display =
        "block";


    toast.style.opacity =
        "1";


    setTimeout(
        function () {

            toast.style.opacity =
                "0";


            setTimeout(
                function () {

                    toast.style.display =
                        "none";

                },
                400
            );

        },
        3000
    );
}


/* ============================================================
   OTP INPUT BOX BEHAVIOR
============================================================ */

function setupOTPInputs() {

    const otpInputs =
        Array.from(
            document.querySelectorAll(
                ".otp-input"
            )
        );


    if (
        otpInputs.length === 0
    ) {

        return;
    }


    otpInputs.forEach(
        function (
            input,
            index
        ) {


            /* ------------------------------------------------
               ONLY ALLOW ONE NUMBER
            ------------------------------------------------ */

            input.addEventListener(
                "input",
                function () {

                    this.value =
                        this.value
                            .replace(
                                /[^0-9]/g,
                                ""
                            )
                            .slice(
                                0,
                                1
                            );


                    if (
                        this.value &&
                        index <
                        otpInputs.length - 1
                    ) {

                        otpInputs[
                            index + 1
                        ].focus();
                    }
                }
            );


            /* ------------------------------------------------
               BACKSPACE
            ------------------------------------------------ */

            input.addEventListener(
                "keydown",
                function (event) {

                    if (
                        event.key ===
                        "Backspace" &&
                        !this.value &&
                        index > 0
                    ) {

                        otpInputs[
                            index - 1
                        ].focus();
                    }
                }
            );


            /* ------------------------------------------------
               PASTE 4 DIGIT OTP
            ------------------------------------------------ */

            input.addEventListener(
                "paste",
                function (event) {

                    event.preventDefault();


                    const pastedData =
                        (
                            event.clipboardData ||
                            window.clipboardData
                        )
                            .getData(
                                "text"
                            )
                            .replace(
                                /[^0-9]/g,
                                ""
                            )
                            .slice(
                                0,
                                4
                            );


                    if (
                        pastedData.length ===
                        0
                    ) {

                        return;
                    }


                    pastedData
                        .split("")
                        .forEach(
                            function (
                                digit,
                                digitIndex
                            ) {

                                if (
                                    otpInputs[
                                        digitIndex
                                    ]
                                ) {

                                    otpInputs[
                                        digitIndex
                                    ].value =
                                        digit;
                                }
                            }
                        );


                    const lastIndex =
                        Math.min(
                            pastedData.length - 1,
                            otpInputs.length - 1
                        );


                    otpInputs[
                        lastIndex
                    ].focus();
                }
            );
        }
    );
}


/* ============================================================
   AUTO COST UPDATE
============================================================ */

function setupCostListeners() {

    document
        .getElementById(
            "copies"
        )
        ?.addEventListener(
            "input",
            calculateCost
        );


    document
        .getElementById(
            "fromPage"
        )
        ?.addEventListener(
            "input",
            calculateCost
        );


    document
        .getElementById(
            "toPage"
        )
        ?.addEventListener(
            "input",
            calculateCost
        );


    document
        .getElementById(
            "printType"
        )
        ?.addEventListener(
            "change",
            calculateCost
        );


    document
        .getElementById(
            "colorPages"
        )
        ?.addEventListener(
            "input",
            calculateCost
        );


    document
        .getElementById(
            "instructions"
        )
        ?.addEventListener(
            "input",
            calculateCost
        );
}


/* ============================================================
   SHOW PASSWORD
============================================================ */

function togglePassword() {

    const pass =
        document.getElementById(
            "password"
        );


    if (!pass) {
        return;
    }


    if (
        pass.type ===
        "password"
    ) {

        pass.type =
            "text";

    }

    else {

        pass.type =
            "password";
    }
}


/* ============================================================
   STUDENT FORGOT PASSWORD INITIALIZATION

   Initial state:
   - USN + Email are visible.
   - OTP and password sections are hidden until their prior step succeeds.
============================================================ */

function initializeStudentForgotPassword() {

    const usnInput =
        document.getElementById(
            "fusn"
        );

    const emailInput =
        document.getElementById(
            "femail"
        );

    const otpSection =
        document.getElementById(
            "otpSection"
        );

    const passwordSection =
        document.getElementById(
            "passwordSection"
        );

    const verifyButton =
        document.getElementById(
            "verifyOTPBtn"
        );

    const newPassword =
        document.getElementById(
            "newpassword"
        );

    const confirmPassword =
        document.getElementById(
            "confirmPassword"
        );

    const resetButton =
        document.getElementById(
            "resetPasswordBtn"
        );


    /* --------------------------------------------------------
       IF NOT FORGOT PASSWORD PAGE
    -------------------------------------------------------- */

    if (
        !usnInput &&
        !emailInput &&
        !otpSection &&
        !passwordSection &&
        !verifyButton &&
        !newPassword
    ) {

        return;
    }


    console.log(
        "================================="
    );

    console.log(
        "STUDENT FORGOT PASSWORD PAGE"
    );

    console.log(
        "OTP and Password sections hidden initially."
    );

    console.log(
        "================================="
    );


    /* --------------------------------------------------------
       USN
    -------------------------------------------------------- */

    if (usnInput) {

        usnInput.disabled =
            false;

        usnInput.readOnly =
            false;
    }


    /* --------------------------------------------------------
       EMAIL
    -------------------------------------------------------- */

    if (emailInput) {

        emailInput.disabled =
            false;

        emailInput.readOnly =
            false;
    }


    /* --------------------------------------------------------
       OTP SECTION - HIDDEN INITIALLY
    -------------------------------------------------------- */

    if (otpSection) {

        otpSection.hidden = true;

        otpSection.style.display =
            "none";

        otpSection.style.removeProperty("visibility");
        otpSection.style.removeProperty("opacity");
        otpSection.style.removeProperty("pointer-events");
    }


    /* --------------------------------------------------------
       OTP INPUTS

       Enabled initially.
    -------------------------------------------------------- */

    setOTPInputsDisabled(false);


    /* --------------------------------------------------------
       PASSWORD SECTION - HIDDEN INITIALLY
    -------------------------------------------------------- */

    if (passwordSection) {

        passwordSection.hidden = true;

        passwordSection.style.display =
            "none";

        passwordSection.style.removeProperty("visibility");
        passwordSection.style.removeProperty("opacity");
        passwordSection.style.removeProperty("pointer-events");
    }


    /* --------------------------------------------------------
       PASSWORD FIELDS
    -------------------------------------------------------- */

    if (newPassword) {

        newPassword.disabled =
            false;

        newPassword.readOnly =
            false;
    }


    if (confirmPassword) {

        confirmPassword.disabled =
            false;

        confirmPassword.readOnly =
            false;
    }


    if (resetButton) {

        resetButton.disabled =
            false;
    }


    /* --------------------------------------------------------
       VERIFY BUTTON
    -------------------------------------------------------- */

    if (verifyButton) {

        verifyButton.disabled =
            false;
    }


    /* --------------------------------------------------------
       RESTORE SAVED USN + EMAIL
    -------------------------------------------------------- */

    restoreForgotPasswordState();
    restoreForgotPasswordOTP();

    console.log(
        "Student forgot-password state initialized."
    );
}


async function restorePendingOrderConfirmation() {
    try {
        const raw = sessionStorage.getItem("smartXeroxPendingConfirmation");
        if (!raw || !window.SmartXeroxQueue) return;
        const pending = JSON.parse(raw);
        if (!pending?.orderId) return;
        const orders = await SmartXeroxQueue.getOrders(SmartXeroxQueue.localDateKey());
        const order = orders.find(o => String(o.id) === String(pending.orderId));
        if (order && order.status === "WAITING") {
            showPersistentOrderConfirmation(order);
        } else {
            sessionStorage.removeItem("smartXeroxPendingConfirmation");
        }
    } catch (e) {
        console.warn("Unable to restore order confirmation:", e);
    }
}

/* ============================================================
   DOM CONTENT LOADED
============================================================ */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        console.log(
            "Student app.js loaded successfully."
        );


        setupPDFPageCount();

        setupCostListeners();

        setupOTPInputs();

        initializeStudentForgotPassword();

        loadQueue();
        if (document.getElementById("pdfFile")) restorePendingOrderConfirmation();

        if (document.getElementById("queueList") && window.SmartXeroxQueue) {
            setInterval(loadQueue, 2000);
            window.addEventListener("smart-xerox-queue-updated", loadQueue);
        }
    }
);
