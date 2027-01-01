import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";
import prisma from "@/lib/prisma";

export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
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

        const { id: conversationId } = await params;

        const body = await request.json();
        const { memberIds } = body;


        if (
            !Array.isArray(memberIds) || memberIds.length === 0 || !memberIds.every(
                (id) => typeof id === "string" && id.trim()
            )
        ) {
            return NextResponse.json(
                {
                    message: "Please provide a non-empty array containing only valid member IDs.",
                },
                { status: 400 }
            );
        }
        const conversation = await prisma.conversation.findFirst({
            where: {
                id: conversationId,
                type: "GROUP",
                members: {
                    some: {
                        userId: session.sub,
                    },
                },
            },
        });

        if (!conversation) {
            return NextResponse.json(
                { message: "Group conversation not found." },
                { status: 404 }
            );
        }

        const uniqueMemberIds = [
            ...new Set(memberIds.map((id: string) => id.trim())),
        ];

        const existingMembers = await prisma.conversationMember.findMany({
            where: {
                conversationId,
                userId: {
                    in: uniqueMemberIds,
                },
            },
            select: {
                userId: true,
            },
        });

        const existingMemberIds = new Set(
            existingMembers.map((member) => member.userId)
        );

        const newMemberIds = uniqueMemberIds.filter(
            (userId) => !existingMemberIds.has(userId)
        );

        if (newMemberIds.length === 0) {
            return NextResponse.json(
                { message: "All provided users are already members of this group." },
                { status: 200 }
            );
        }

        const users = await prisma.user.findMany({
            where: {
                id: {
                    in: newMemberIds,
                },
            },
            select: {
                id: true,
            },
        });

        if (users.length !== newMemberIds.length) {
            return NextResponse.json(
                { message: "One or more users could not be found." },
                { status: 404 }
            );
        }

        const addedMembers = await prisma.conversationMember.createMany({
            data: newMemberIds.map((userId) => ({
                userId,
                conversationId,
            })),
        });

        return NextResponse.json(
            {
                message: "Members added successfully.",
                addedCount: addedMembers.count,
            },
            { status: 200 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}