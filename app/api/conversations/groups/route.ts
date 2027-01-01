import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";
import prisma from "@/lib/prisma";

export async function POST(request: NextRequest) {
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

        const body = await request.json();

        const { name, memberIds } = body;

        if (typeof name !== "string" || !name.trim()) {
            return NextResponse.json(
                { message: "A valid group name is required." },
                { status: 400 }
            );
        }

        if (!Array.isArray(memberIds) || memberIds.length === 0 ||
            !memberIds.every(
                (id) => typeof id === "string" && id.trim()
            )
        ) {
            return NextResponse.json(
                { message: "Member IDs must be a non-empty- array of valid strings." },
                { status: 400 }
            );
        }

        const uniqueMemberIds = [
            ...new Set(memberIds.map((id: string) => id.trim()))
        ].filter((id) => id !== session.sub);

        if (uniqueMemberIds.length === 0) {
            return NextResponse.json(
                { message: "A group must have at least one other member." },
                { status: 400 }
            );
        }

        const members = await prisma.user.findMany({
            where: {
                id: {
                    in: uniqueMemberIds,
                },
            },
            select: {
                id: true,
            },
        });

        if (members.length !== uniqueMemberIds.length) {
            return NextResponse.json(
                { message: "One or more members could not be found." },
                { status: 404 }
            );
        }

        const allMemberIds = [
            session.sub,
            ...uniqueMemberIds,
        ];

        const conversation = await prisma.conversation.create({
            data: {
                type: "GROUP",
                name: name.trim(),
                members: {
                    create: allMemberIds.map((userId) => ({
                        user: {
                            connect: {
                                id: userId,
                            },
                        },
                    })),
                },
            },
            include: {
                members: true,
            },
        });

        return NextResponse.json(
            { conversation },
            { status: 201 }
        );

    } catch (error) {
        return handleApiError(error);
    }
}