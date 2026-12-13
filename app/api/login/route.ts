import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import bcrypt from "bcrypt";

export async function POST(request: Request) {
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

    const user = await prisma.user.findUnique({
        where: {
            email: normalizedEmail,
        }
    })

    if (!user) {
        return NextResponse.json(
            {message: "Invalid email or password."},
            {status: 401}
        )
    }

    const isPasswordCorrect = await bcrypt.compare(password , user.passwordHash);
    
    if (!isPasswordCorrect) {
        return NextResponse.json(
            {message: "Invalid email or password."},
            {status: 401}
        )
    }

    return NextResponse.json(
        {message: "Login successful."}
    )
}