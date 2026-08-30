const fs = require("fs");
 const path = require("path");
 constnodemailer = require("nodemailer");

const filePath = path.join(__dirname, "../data.json");

const emailUser = (process.env.EMAIL_USER || "your_email@gmail.com").trim();
const emailPass = (process.env.EMAIL_PASSWORD || "your_app_password").trim();

// Configure email service using Gmail SMTP
const nodemailer = require("nodemailer");
const transporter = nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 465,
    secure: true,
    auth: {
        user: emailUser,
        pass: emailPass
    },
    tls: {
        rejectUnauthorized: false
    }
});

transporter.verify((error, success) => {
    if (error) {
        console.error('Email transporter verification failed:', error);
    } else {
        console.log('Email transporter is ready to send messages');
    }
});

// Helper function to send OTP via email
async function sendOTPEmail(userEmail, userName, otp) {
    try {
        if(emailUser === "your_email@gmail.com" || emailPass === "your_app_password"){
            console.log("Email credentials are not configured properly. OTP would be: " + otp);
            console.log("To enable real email, configure EMAIL_USER and EMAIL_PASSWORD in backend/.env and restart the server.");
            return { success: false, error: "Email credentials not configured" };
        }

        const mailOptions = {
            from: emailUser,
            to: userEmail,
            subject: "Smart Xerox - Password Reset OTP",
            html: `
            <div style="font-family: Arial, sans-serif; background-color: #f4f4f4; padding: 20px;">
                <div style="background-color: white; padding: 30px; border-radius: 5px; max-width: 500px; margin: 0 auto;">
                    <h2 style="color: #333;">Password Reset Request</h2>
                    <p>Hello <strong>${userName}</strong>,</p>
                    <p>You requested to reset your Smart Xerox account password.</p>
                    
                    <div style="background-color: #f0f0f0; padding: 20px; text-align: center; border-radius: 5px; margin: 20px 0;">
                        <p style="margin: 0; color: #666;">Your OTP:</p>
                        <h1 style="margin: 10px 0; color: #2196F3; letter-spacing: 5px;">${otp}</h1>
                    </div>
                    
                    <p style="color: #666; font-size: 14px;">
                        <strong>⏱️ This OTP is valid for 10 minutes only.</strong>
                    </p>
                    
                    <p style="color: #666; font-size: 14px;">
                        If you didn't request this, please ignore this email.
                    </p>
                    
                    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
                    
                    <p style="color: #999; font-size: 12px;">
                        Smart Xerox Management System<br>
                        Do not reply to this email.
                    </p>
                </div>
            </div>
            `
        };

        await transporter.sendMail(mailOptions);
        console.log("OTP email sent successfully to:", userEmail);
        return { success: true };
    } catch (error) {
        console.error("Email sending error:", error);
        return { success: false, error: error.message };
    }
}

// Ensure the user database file exists and has a valid structure
function ensureDataFile() {
    try {
        if (!fs.existsSync(filePath)) {
            fs.writeFileSync(filePath, JSON.stringify({ users: [] }, null, 2));
            return;
        }

        const rawData = fs.readFileSync(filePath, "utf8").trim();

        if (!rawData) {
            fs.writeFileSync(filePath, JSON.stringify({ users: [] }, null, 2));
            return;
        }

        const parsedData = JSON.parse(rawData);

        if (!parsedData || typeof parsedData !== "object") {
            throw new Error("Invalid database format");
        }

        if (!Array.isArray(parsedData.users)) {
            parsedData.users = [];
            fs.writeFileSync(filePath, JSON.stringify(parsedData, null, 2));
        }
    } catch (error) {
        if (error instanceof SyntaxError) {
            console.warn("Data file is invalid. Resetting database.");
            fs.writeFileSync(filePath, JSON.stringify({ users: [] }, null, 2));
            return;
        }
        console.error("Error preparing user database:", error);
        throw new Error("Database error");
    }
}

// Helper function to read users
function getUsers() {
    try {
        ensureDataFile();
        const data = fs.readFileSync(filePath, "utf8").trim();
        const parsedData = JSON.parse(data);
        return Array.isArray(parsedData.users) ? parsedData.users : [];
    } catch (error) {
        console.error("Error reading users:", error);
        throw new Error("Database error");
    }
}

// Helper function to save users
function saveUsers(users) {
    try {
        ensureDataFile();
        fs.writeFileSync(filePath, JSON.stringify({ users }, null, 2));
    } catch (error) {
        console.error("Error saving users:", error);
        throw new Error("Database error");
    }
}

exports.registerUser = (req, res) => {
    try {
        const { name, usn, email, password } = req.body;

        if(!name || !usn || !email || !password){
            return res.status(400).json({ message: "All fields are required" });
        }

        if(!email.includes("@")){
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        let users = getUsers();

        const userExists = users.find(user => user.usn === usn || user.email === email);

        if(userExists){
            return res.status(400).json({ message: "USN or Email already registered" });
        }

        users.push({ name, usn, email, password });

        saveUsers(users);

        res.status(201).json({ message: "Registration successful" });
    } catch (error) {
        console.error("Register error:", error);
        res.status(500).json({ message: "Server error during registration" });
    }
};

exports.loginUser = (req, res) => {
    try {
        const { usn, password } = req.body;

        if(!usn || !password){
            return res.status(400).json({ message: "USN and password are required" });
        }

        let users = getUsers();

        const user = users.find(user => user.usn === usn);

        if(!user){
            return res.status(400).json({ message: "Invalid USN" });
        }

        if(user.password !== password){
            return res.status(400).json({ message: "Invalid Password" });
        }

        res.json({ message: "Login successful", user: { name: user.name, usn: user.usn, email: user.email } });
        console.log("Login successful for USN:", usn);
    } catch (error) {
        console.error("Login error:", error);
        res.status(500).json({ message: "Server error during login" });
    }
};

exports.forgotPassword = async (req, res) => {
    try {
        console.log("Forgot Password Request:", req.body);

        const { usn, email } = req.body;

        if(!usn || !email){
            return res.status(400).json({ message: "USN and Email are required" });
        }

        if(!email.includes("@")){
            return res.status(400).json({ message: "Please enter a valid email address" });
        }

        let users = getUsers();

        const user = users.find(user =>
            user.usn.trim().toUpperCase() === usn.trim().toUpperCase() &&
            user.email?.trim().toLowerCase() === email.trim().toLowerCase()
        );

        if(!user){
            return res.status(400).json({ message: "USN and Email do not match" });
        }

        const otp = Math.floor(1000 + Math.random() * 9000);

        user.otp = otp;
        user.otpExpiry = new Date().getTime() + (10 * 60 * 1000); // OTP valid for 10 minutes

        saveUsers(users);

        console.log("OTP generated:", otp, "for USN:", usn, "Email:", email);

        const emailResult = await sendOTPEmail(email, user.name, otp);

        if(emailResult.success){
            res.json({ 
                message: "OTP sent to your email. Please check your inbox.",
                success: true 
            });
        }
        else{
            res.json({ 
                message: "Email sending failed: " + emailResult.error + ". Fix EMAIL_USER/EMAIL_PASSWORD in backend/.env.",
                success: false,
                generatedOTP: otp
            });
        }

    } catch (error) {
        console.error("Forgot Password error:", error);
        res.status(500).json({ message: "Server error. Please try again." });
    }
};

exports.verifyOTP = (req, res) => {
    try {
        const { usn, otp } = req.body;

        if(!usn || !otp){
            return res.status(400).json({ message: "USN and OTP are required" });
        }

        let users = getUsers();

        const user = users.find(user =>
            user.usn.trim().toUpperCase() === usn.trim().toUpperCase()
        );

        if(!user){
            return res.status(400).json({ message: "User not found" });
        }

        // Check if OTP matches
        if(String(user.otp) !== String(otp)){
            return res.status(400).json({ message: "Invalid OTP" });
        }

        // Check if OTP has expired (10 minutes)
        if(user.otpExpiry && new Date().getTime() > user.otpExpiry){
            return res.status(400).json({ message: "OTP has expired. Request a new OTP." });
        }

        user.otpVerified = true;
        saveUsers(users);

        console.log("OTP verified for USN:", usn);

        res.json({ 
            message: "OTP Verified Successfully", 
            success: true 
        });
    } catch (error) {
        console.error("Verify OTP error:", error);
        res.status(500).json({ message: "Server error during OTP verification" });
    }
};

exports.resetPassword = (req, res) => {
    try {
        const { usn, newPassword } = req.body;

        if(!usn || !newPassword){
            return res.status(400).json({ message: "USN and new password are required" });
        }

        let users = getUsers();

        const user = users.find(user => user.usn.trim().toUpperCase() === usn.trim().toUpperCase());

        if(!user){
            return res.status(400).json({ message: "User not found" });
        }

        if(!user.otpVerified){
            return res.status(400).json({ message: "OTP verification required before resetting password" });
        }

        user.password = newPassword;
        user.otp = undefined;
        user.otpExpiry = undefined;
        user.otpVerified = false;

        saveUsers(users);

        console.log("Password reset for USN:", usn);

        res.json({ message: "Password reset successful" });
    } catch (error) {
        console.error("Reset Password error:", error);
        res.status(500).json({ message: "Server error during password reset" });
    }
};