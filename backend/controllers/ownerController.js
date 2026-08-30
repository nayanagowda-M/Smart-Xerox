const fs = require("fs");
const path = require("path");
const nodemailer = require("nodemailer");


// =====================================================
// OWNER DATA FILE
// =====================================================

const ownerFilePath = path.join(
    __dirname,
    "../data/owners.json"
);


// =====================================================
// EMAIL TRANSPORTER
// =====================================================

const transporter = nodemailer.createTransport({

    service: "gmail",

    auth: {

        user: process.env.EMAIL_USER,

        pass: process.env.EMAIL_PASSWORD

    }

});


// =====================================================
// READ OWNERS
// =====================================================

function getOwners() {

    try {

        if (!fs.existsSync(ownerFilePath)) {

            return {
                owners: []
            };

        }


        const data =
            fs.readFileSync(
                ownerFilePath,
                "utf8"
            );


        if (!data.trim()) {

            return {
                owners: []
            };

        }


        const parsedData =
            JSON.parse(data);


        if (!parsedData.owners) {

            parsedData.owners = [];

        }


        return parsedData;

    }

    catch (error) {

        console.error(
            "Error reading owners.json:",
            error
        );


        return {
            owners: []
        };

    }

}


// =====================================================
// SAVE OWNERS
// =====================================================

function saveOwners(data) {

    try {

        fs.writeFileSync(

            ownerFilePath,

            JSON.stringify(
                data,
                null,
                2
            )

        );

    }

    catch (error) {

        console.error(
            "Error saving owners.json:",
            error
        );

        throw error;

    }

}


// =====================================================
// OWNER REGISTER
// =====================================================

const ownerRegister = (req, res) => {

    try {

        const {
            name,
            ownerId,
            email,
            password
        } = req.body;


        if (
            !name ||
            !ownerId ||
            !email ||
            !password
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please fill all fields."

            });

        }


        const data =
            getOwners();


        const existingOwner =
            data.owners.find(
                owner =>
                    owner.ownerId === ownerId ||
                    owner.email === email
            );


        if (existingOwner) {

            return res.status(400).json({

                success: false,

                message:
                    "Owner ID or email already exists."

            });

        }


        const newOwner = {

            name: name,

            ownerId: ownerId,

            email: email,

            password: password,

            otpVerified: false

        };


        data.owners.push(
            newOwner
        );


        saveOwners(data);


        return res.status(201).json({

            success: true,

            message:
                "Owner account created successfully!"

        });

    }

    catch (error) {

        console.error(
            "Owner Registration Error:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to create owner account."

        });

    }

};


// =====================================================
// OWNER LOGIN
// =====================================================

const ownerLogin = (req, res) => {

    try {

        const {
            ownerId,
            password
        } = req.body;


        if (!ownerId || !password) {

            return res.status(400).json({

                success: false,

                message:
                    "Owner ID and password are required."

            });

        }


        const data =
            getOwners();


        const owner =
            data.owners.find(

                item =>
                    item.ownerId === ownerId &&
                    item.password === password

            );


        if (!owner) {

            return res.status(401).json({

                success: false,

                message:
                    "Invalid owner ID or password."

            });

        }


        return res.status(200).json({

            success: true,

            message:
                "Login successful.",

            owner: {

                name:
                    owner.name,

                ownerId:
                    owner.ownerId,

                email:
                    owner.email

            }

        });

    }

    catch (error) {

        console.error(
            "Owner Login Error:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to login."

        });

    }

};


// =====================================================
// OWNER FORGOT PASSWORD - SEND OTP
// =====================================================

async function ownerForgotPassword(req, res) {

    try {

        const {
            ownerId,
            email
        } = req.body;


        console.log(
            "Owner forgot password request:",
            ownerId,
            email
        );


        if (!ownerId || !email) {

            return res.status(400).json({

                success: false,

                message:
                    "Owner ID and email are required."

            });

        }


        const data =
            getOwners();


        const owner =
            data.owners.find(

                item =>
                    item.ownerId === ownerId &&
                    item.email === email

            );


        if (!owner) {

            return res.status(404).json({

                success: false,

                message:
                    "Owner ID and email do not match."

            });

        }


        // =================================================
        // GENERATE 6 DIGIT OTP
        // =================================================

        const otp =
            Math.floor(
                100000 +
                Math.random() * 900000
            ).toString();


        // =================================================
        // OTP EXPIRY - 5 MINUTES
        // =================================================

        const otpExpiry =
            Date.now() +
            (5 * 60 * 1000);


        owner.otp =
            otp;


        owner.otpExpiry =
            otpExpiry;


        owner.otpVerified =
            false;


        saveOwners(data);


        // =================================================
        // SEND EMAIL
        // =================================================

        const mailOptions = {

            from:
                process.env.EMAIL_USER,

            to:
                email,

            subject:
                "Smart Xerox - Owner Password Reset OTP",

            text:
                `Your Smart Xerox Owner password reset OTP is ${otp}.

This OTP is valid for 5 minutes.

If you did not request a password reset, please ignore this email.`

        };


        await transporter.sendMail(
            mailOptions
        );


        console.log(
            "Owner OTP sent successfully to:",
            email
        );


        return res.status(200).json({

            success: true,

            message:
                "OTP sent successfully."

        });

    }

    catch (error) {

        console.error(
            "Owner Forgot Password Error:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to send OTP."

        });

    }

}


// =====================================================
// VERIFY OWNER OTP
// =====================================================

async function verifyOwnerOTP(req, res) {

    try {

        const {
            ownerId,
            email,
            otp
        } = req.body;


        console.log(
            "Owner OTP verification request:",
            ownerId,
            email,
            otp
        );


        if (
            !ownerId ||
            !email ||
            !otp
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Owner ID, email and OTP are required."

            });

        }


        const data =
            getOwners();


        const owner =
            data.owners.find(

                item =>
                    item.ownerId === ownerId &&
                    item.email === email

            );


        if (!owner) {

            return res.status(404).json({

                success: false,

                message:
                    "Owner not found."

            });

        }


        // =================================================
        // OTP EXISTS?
        // =================================================

        if (
            !owner.otp ||
            !owner.otpExpiry
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please request a new OTP."

            });

        }


        // =================================================
        // OTP EXPIRED?
        // =================================================

        if (
            Date.now() >
            owner.otpExpiry
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "OTP has expired. Please request a new OTP."

            });

        }


        // =================================================
        // WRONG OTP
        // =================================================

        if (
            String(owner.otp) !==
            String(otp)
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Invalid OTP. Please enter the correct OTP."

            });

        }


        // =================================================
        // CORRECT OTP
        // =================================================

        owner.otpVerified =
            true;


        saveOwners(data);


        console.log(
            "Owner OTP verified successfully:",
            ownerId
        );


        return res.status(200).json({

            success: true,

            message:
                "OTP verified successfully."

        });

    }

    catch (error) {

        console.error(
            "Owner OTP Verification Error:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "OTP verification failed."

        });

    }

}


// =====================================================
// RESET OWNER PASSWORD
// =====================================================

async function resetOwnerPassword(req, res) {

    try {

        const {
            ownerId,
            email,
            password
        } = req.body;


        console.log(
            "Owner password reset request:",
            ownerId,
            email
        );


        if (
            !ownerId ||
            !email ||
            !password
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Owner ID, email and password are required."

            });

        }


        if (
            password.length < 6
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Password must contain at least 6 characters."

            });

        }


        const data =
            getOwners();


        const owner =
            data.owners.find(

                item =>
                    item.ownerId === ownerId &&
                    item.email === email

            );


        if (!owner) {

            return res.status(404).json({

                success: false,

                message:
                    "Owner not found."

            });

        }


        // =================================================
        // OTP MUST BE VERIFIED
        // =================================================

        if (
            owner.otpVerified !== true
        ) {

            return res.status(400).json({

                success: false,

                message:
                    "Please verify OTP first."

            });

        }


        // =================================================
        // CHANGE PASSWORD
        // =================================================

        owner.password =
            password;


        // =================================================
        // REMOVE OTP DATA
        // =================================================

        delete owner.otp;

        delete owner.otpExpiry;


        owner.otpVerified =
            false;


        saveOwners(data);


        console.log(
            "Owner password reset successfully:",
            ownerId
        );


        return res.status(200).json({

            success: true,

            message:
                "Password reset successfully."

        });

    }

    catch (error) {

        console.error(
            "Owner Reset Password Error:",
            error
        );


        return res.status(500).json({

            success: false,

            message:
                "Unable to reset password."

        });

    }

}


// =====================================================
// EXPORT
// =====================================================

module.exports = {

    ownerRegister,

    ownerLogin,

    ownerForgotPassword,

    verifyOwnerOTP,

    resetOwnerPassword

};