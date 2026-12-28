import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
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

        const { id: conversationId } = await params

        const membership = await prisma.conversationMember.findUnique({
            where: {
                userId_conversationId: {
                    userId: session.sub,
                    conversationId,
                },
            },
        });

        if (!membership) {
            return NextResponse.json(
                { message: "Conversation not found." },
                { status: 404 }
            );
        }

        const messages = await prisma.message.findMany({
            where: {
                conversationId,
            },
            orderBy: {
                createdAt: "asc",
            },
        });

        return NextResponse.json(
            { messages },
            { status: 200 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}
