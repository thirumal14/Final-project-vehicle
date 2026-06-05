import express from 'express';
import OTP from '../models/OTP.js';

const router = express.Router();

// Send OTP
router.post('/send', async (req, res) => {
    const { phone } = req.body;
    if (!phone) return res.status(400).json({ message: 'Phone number is required' });

    try {
        // Generate random 6 digit code
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        
        // Expiration: 3 minutes from now
        const expiresAt = new Date(Date.now() + 3 * 60 * 1000);

        // Delete any existing OTP for this phone
        await OTP.deleteMany({ phone });

        // Save new OTP
        const newOTP = new OTP({ phone, code, expiresAt });
        await newOTP.save();

        // In a real system, you'd use Twilio/AWS SNS/etc here.
        // For now, we simulate success and log to console if needed.
        console.log(`[REAL OTP SENT] To: ${phone}, Code: ${code}`);

        res.json({ message: 'OTP sent successfully. Valid for 3 minutes.' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

// Verify OTP
router.post('/verify', async (req, res) => {
    const { phone, code } = req.body;
    
    try {
        const otpRecord = await OTP.findOne({ phone, code });

        if (!otpRecord) {
            return res.status(400).json({ message: 'Invalid or expired verification code.' });
        }

        if (new Date() > otpRecord.expiresAt) {
            await OTP.deleteOne({ _id: otpRecord._id });
            return res.status(400).json({ message: 'Verification code has expired.' });
        }

        // Success - delete spent OTP
        await OTP.deleteOne({ _id: otpRecord._id });
        res.json({ success: true, message: 'Phone number verified!' });
    } catch (err) {
        res.status(500).json({ message: err.message });
    }
});

export default router;
