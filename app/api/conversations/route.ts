
import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import prisma from "@/lib/prisma";
import { handleApiError } from "@/lib/api-central-error-handler";

export async function POST(request: NextRequest) {
    try {
        // Authenticate the requesting user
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

        // Read the request body
        const body = await request.json();
        const { recipientId } = body;

        // Validate recipient ID
        if (typeof recipientId !== "string" || !recipientId.trim()) {
            return NextResponse.json(
                { message: "A valid recipient ID is required." },
                { status: 400 }
            )
        }

        const recipient = await prisma.user.findUnique({
            where: {
                id: recipientId,
            },
            select: {
                id: true,
            },
        });

        if (!recipient) {
            return NextResponse.json(
                { message: "Recipient not found." },
                { status: 404 }
            );
        }

        // Check whether a direct conversation already exists
        const existingConversation = await prisma.conversation.findFirst({
            where: {
                type: "DIRECT",
                AND: [
                    // The currently logged-in user must be a member
                    {
                        members: {
                            some: {
                                userId: session.sub,
                            },
                        },
                    },

                    // The recipient must also be a member
                    {
                        members: {
                            some: {
                                userId: recipientId,
                            },
                        },
                    },

                    // Every member must be either the current user or the recipient
                    {
                        members: {
                            every: {
                                userId: {
                                    in: [session.sub, recipientId],
                                },
                            },
                        },
                    },
                ],
            },
            include: {
                members: true,
            },
        });

        // If a matching conversation exists, return it
        if (existingConversation) {
            return NextResponse.json(
                { conversation: existingConversation },
                { status: 200 }
            );
        }

        // Otherwise, create a new direct conversation
        const conversation = await prisma.conversation.create({
            data: {
                type: "DIRECT",
                members: {
                    create: [
                        {
                            user: {
                                connect: {
                                    id: session.sub,
                                },
                            },
                        },
                        {
                            user: {
                                connect: {
                                    id: recipientId,
                                },
                            },
                        },
                    ],
                },
            },
            include: {
                members: true,
            },
        });

        // Return the newly created conversation
        return NextResponse.json(
            { conversation },
            { status: 201 }
        );
    } catch (error) {
        return handleApiError(error);
    }
}

export async function GET() {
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

        const conversations = await prisma.conversation.findMany({
            orderBy: {
                updatedAt: "desc",
            },

            where: {
                members: {
                    some: {
                        userId: session.sub,
                    },
                },
            },
            
            include: {
                members: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                name: true,
                                email: true,
                            },
                        },
                    },
                },

                messages: {
                    orderBy: {
                        createdAt: "desc",
                    },
                    take: 1,
                    select: {
                        id: true,
                        content: true,
                        senderId: true,
                        createdAt: true,
                    },
                },
            },
        });

        return NextResponse.json(
            { conversations },
            { status: 200 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}

