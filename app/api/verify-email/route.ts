import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { createHash } from "node:crypto";
import { handleApiError } from "@/lib/api-central-error-handler";

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { token } = body;

        // Validate the token
        if (typeof token !== "string" || !token.trim()) {
            return NextResponse.json(
                { message: "Invalid verification token." },
                { status: 400 }
            );
        }

        // Hash the received token
        const tokenHash = createHash("sha256")
            .update(token)
            .digest("hex");

        // Find the matching verification token
        const verificationToken = await prisma.verificationToken.findUnique({
            where: {
                tokenHash
            }
        });

        if (!verificationToken) {
            return NextResponse.json(
                { message: "Invalid or expired verification link." },
                { status: 400 }
            );
        }

        // Check whether the token has expired
        if (verificationToken.expiresAt <= new Date()) {
            await prisma.verificationToken.delete({
                where: {
                    id: verificationToken.id
                }
            });

            return NextResponse.json(
                { message: "Verification link has expired." },
                { status: 400 }
            );
        }

        // Verify the user's email and delete the token
        await prisma.$transaction([
            prisma.user.update({
                where: {
                    id: verificationToken.userId
                },
                data: {
                    emailVerified: true
                }
            }),

            prisma.verificationToken.delete({
                where: {
                    id: verificationToken.id
                }
            })
        ]);

        return NextResponse.json(
            { message: "Email verified successfully." },
            { status: 200 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}
