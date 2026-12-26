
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

    // Read the request body
    const body = await request.json();
    const { recipientId } = body;

    // Validate recipient ID
    if (
      typeof recipientId !== "string" ||
      !recipientId.trim()
    ) {
      return NextResponse.json(
        { message: "A valid recipient ID is required." },
        { status: 400 }
      );
    }

  } catch (error) {
    return handleApiError(error);
  }
}
