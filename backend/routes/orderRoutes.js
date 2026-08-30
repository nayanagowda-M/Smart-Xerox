const express = require("express");

const {
    registerUser,
    loginUser,
    forgotPassword,
    verifyOTP,
    resetPassword
} = require("../controllers/orderControllers");

const router = express.Router();

// ================================
// STUDENT AUTHENTICATION
// ================================

router.post("/register", registerUser);

router.post("/login", loginUser);

// ================================
// STUDENT FORGOT PASSWORD
// ================================

router.post("/forgot", forgotPassword);

router.post("/verify-otp", verifyOTP);

router.post("/reset-password", resetPassword);

module.exports = router;