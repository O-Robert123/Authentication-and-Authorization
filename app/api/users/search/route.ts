import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";
import prisma from "@/lib/prisma";

export async function GET(request: NextRequest) {
    try {
        const auth = await requireApiSession();

        if (!auth.ok) {
            return auth.response;
        }

        const session = auth.session;

        if (!session.sub) {
            return NextResponse.json(
                { message: "Invalid session." },
                { status: 401 }
            );
        }
        const searchParams = request.nextUrl.searchParams;
        const query = searchParams.get("q");
        if (!query || !query.trim()) {
            return NextResponse.json(
                { message: "Search query is required." },
                { status: 400 }
            );
        }

        const users = await prisma.user.findMany({
            where: {
                AND: [
                    {
                        id: {
                            not: session.sub,
                        },
                    },
                    {
                        OR: [
                            {
                                name: {
                                    contains: query.trim(),
                                    mode: "insensitive",
                                },
                            },
                            {
                                email: {
                                    contains: query.trim(),
                                    mode: "insensitive",
                                },
                            },
                        ],
                    },
                ],
            },
            select: {
                id: true,
                name: true,
                email: true,
            },
            take: 20,
        });

        return NextResponse.json(
            { users },
            { status: 200 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}