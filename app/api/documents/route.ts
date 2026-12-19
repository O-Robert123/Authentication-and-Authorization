
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";

export async function POST(request: Request) {
  // 1. Verify that the user is authenticated.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Read the document details sent by the client.
  let body;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { message: "Invalid JSON body." },
      { status: 400 }
    );
  }

  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json(
      { message: "Request body must be a JSON object." },
      { status: 400 }
    );
  }

  const { title, content } = body;

  // 3. Validate the submitted data.
  if (
    typeof title !== "string" ||
    typeof content !== "string" ||
    !title.trim() ||
    !content.trim()
  ) {
    return NextResponse.json(
      { message: "Title and content are required." },
      { status: 400 }
    );
  }

  // 4. Create the document and associate it with the logged-in user.
  try {
    const document = await prisma.document.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        ownerId: auth.session.sub!,
      },
    });

    // 5. Return the created document.
    return NextResponse.json(
      {
        message: "Document created successfully.",
        document,
      },
      { status: 201 }
    );
  }
  catch (error) {
    return handleApiError(error);
  };
}

export async function GET() {
  // 1. Verify authentication.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Retrieve documents belonging to the logged-in user.
  try {
    const documents = await prisma.document.findMany({
      where: {
        ownerId: auth.session.sub!,
      },
      orderBy: {
        createdAt: "desc",
      },
    });
  // 3. Return the documents.
    return NextResponse.json({
      message: "Documents retrieved successfully.",
      documents,
    });
  } catch (error) {
    return handleApiError(error);
  };
}