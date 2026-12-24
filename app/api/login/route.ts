import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";
import { signToken } from "@/lib/auth";
import { cookies } from "next/headers";
import { getClientIp } from "@/lib/get-client-ip";
import { loginLimiter, loginEmailLimiter } from "@/lib/rate-limit";
import { createHash } from "node:crypto";
import { handleApiError } from "@/lib/api-central-error-handler";

export async function POST(request: Request) {
    // 1. Check the IP-based limit
    const ip = getClientIp(request);

    try {
        const ipLimit = await loginLimiter.limit(ip);

        if (!ipLimit.success) {
            return NextResponse.json(
                { message: "Too many login attempts. Please try again later." },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(
                            Math.max(1, Math.ceil((ipLimit.reset - Date.now()) / 1000))
                        ),
                    },
                }
            );
        }
    }
    catch (error) {
        return handleApiError(error)
    }

    const formData = await request.formData();

    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || typeof password !== "string") {
        return NextResponse.json(
            { message: "Email and password are required" },
            { status: 400 }
        );
    }

    const normalizedEmail = email.trim().toLowerCase();

    // 2. Hash the email before using it as a rate-limit identifier
    const emailIdentifier = createHash("sha256")
        .update(normalizedEmail)
        .digest("hex");

    // 3. Check the email-based remaining request limit
    try {
        const emailLimit = await loginEmailLimiter.getRemaining(emailIdentifier);

        if (emailLimit.remaining <= 0) {
            return NextResponse.json(
                { message: "Too many failed login attempts. Please try again later." },
                {
                    status: 429,
                    headers: {
                        "Retry-After": String(
                            Math.max(1, Math.ceil((emailLimit.reset - Date.now()) / 1000))
                        ),
                    },
                }
            );
        }
    }
    catch (error) {
        return handleApiError(error)
    }

    // 4. Continue with normal authentication
    const user = await prisma.user.findUnique({
        where: {
            email: normalizedEmail,
        },
    });

    if (!user) {
        try {
            await loginEmailLimiter.limit(emailIdentifier)
        }
        catch (error) {
            return handleApiError(error)
        };

        return NextResponse.json(
            { message: "Invalid email or password." },
            { status: 401 }
        )
    }

    if (!user.emailVerified) {
        return NextResponse.json(
            { message: "Please verify your email before logging in." },
            { status: 403 }
        );
    }

    const isPasswordCorrect = await bcrypt.compare(
        password,
        user.passwordHash
    );

    if (!isPasswordCorrect) {
        try {
            await loginEmailLimiter.limit(emailIdentifier);
        }
        catch (error) {
            return handleApiError(error)
        }

        return NextResponse.json(
            { message: "Invalid email or password." },
            { status: 401 }
        );
    }

    const token = await signToken(user.id);
    const cookieStore = await cookies();

    cookieStore.set("session", token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,
    });

    return NextResponse.json({
        message: "Login successful.",
    });
}