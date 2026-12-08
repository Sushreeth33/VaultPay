import { createHmac } from "crypto";

function getOtpSecret(): string {
    const secret = process.env.OTP_SECRET?.trim();
    if (!secret) {
        throw new Error(
            "Server configuration error: OTP_SECRET environment variable is not set.",
        );
    }
    return secret;
}

export function generateHashTimeOTP(
    bcryptHash: string,
    windowOffset: number = 0,
): string {
    const serverSecret = getOtpSecret();
    const timeWindow = Math.floor(Date.now() / 60000) + windowOffset;
    const dataToHash = `${bcryptHash}:${timeWindow}`;
    const hmac = createHmac("sha256", serverSecret)
        .update(dataToHash)
        .digest("hex");
    const numericValue = parseInt(hmac.substring(0, 8), 16);
    const otp = numericValue % 1000000;

    return otp.toString().padStart(6, "0");
}
