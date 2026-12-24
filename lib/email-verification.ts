import { randomBytes, createHash } from "node:crypto";
import { resend } from "@/lib/resend";

export function generateVerificationToken() {
    const token = randomBytes(32).toString("hex");

    const tokenHash = createHash("sha256")
        .update(token)
        .digest("hex");

    return { token, tokenHash };
}


export function getVerificationExpiry() {
    return new Date(Date.now() + 15 * 60 * 1000);
}


export async function sendVerificationEmail(email: string, token: string) {
    const verificationUrl = `${process.env.APP_URL}/verify-email?token=${token}`;

    const { data, error } = await resend.emails.send({
        from: "My App <onboarding@resend.dev>",
        to: email,
        subject: "Verify your email address",
        html: `
            <h2>Verify your email address</h2>
            <p>Thanks for creating an account!</p>
            <p>Click the link below to verify your email address:</p>
            <a href="${verificationUrl}">Verify Email</a>
            <p>This link expires in 15 minutes.</p>
        `,
    });

    if (error) {
        throw new Error(`Failed to send verification email: ${error.message}`);
    }

    return data;
}