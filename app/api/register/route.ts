import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import prisma from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";

export async function POST(request: Request) {
    const formData = await request.formData();

    const email = formData.get("email");
    const password = formData.get("password");

    if (typeof email !== "string" || !email.includes('@')) {
        return NextResponse.json(
            { message: "Invalid email address." },
            { status: 400 }
        )
    }

    if (typeof password !== "string" || password.length < 8) {
        return NextResponse.json(
            { message: "Invalid password." },
            { status: 400 }
        )
    }

    const normalizedEmail = email.trim().toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 10);

    try {
        const user = await prisma.user.create({
            data: {
                email: normalizedEmail,
                passwordHash: hashedPassword
            }
        })
    } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
            return NextResponse.json(
                { message: "A user with this email already exists." },
                { status: 409 }
            )
        }
        console.log(error);
        return NextResponse.json(
            { message: "Something went wrong. Please try again later." },
            { status: 500 }
        )
    };

    return NextResponse.json(
        { message: "User registered successfully." },
        { status: 201 }
    )
}