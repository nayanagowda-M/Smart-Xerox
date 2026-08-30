const express = require("express");

const router =
    express.Router();


const ownerController =
    require("../controllers/ownerController");


// =====================================================
// DEBUG
// =====================================================

console.log(
    "OWNER CONTROLLER FUNCTIONS:"
);

console.log(
    "ownerRegister:",
    typeof ownerController.ownerRegister
);

console.log(
    "ownerLogin:",
    typeof ownerController.ownerLogin
);

console.log(
    "ownerForgotPassword:",
    typeof ownerController.ownerForgotPassword
);

console.log(
    "verifyOwnerOTP:",
    typeof ownerController.verifyOwnerOTP
);

console.log(
    "resetOwnerPassword:",
    typeof ownerController.resetOwnerPassword
);


// =====================================================
// REGISTER
// =====================================================

router.post(
    "/register",
    ownerController.ownerRegister
);


// =====================================================
// LOGIN
// =====================================================

router.post(
    "/login",
    ownerController.ownerLogin
);


// =====================================================
// FORGOT PASSWORD - SEND OTP
// =====================================================

router.post(
    "/forgot",
    ownerController.ownerForgotPassword
);


// =====================================================
// VERIFY OTP
// =====================================================

router.post(
    "/verify-otp",
    ownerController.verifyOwnerOTP
);


// =====================================================
// RESET PASSWORD
// =====================================================

router.post(
    "/reset-password",
    ownerController.resetOwnerPassword
);


module.exports = router;