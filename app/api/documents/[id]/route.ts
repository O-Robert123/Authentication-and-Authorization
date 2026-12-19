
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/api-auth";
import { handleApiError } from "@/lib/api-central-error-handler";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext
) {
  // 1. Verify that the user is authenticated.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Extract the document ID from the URL.
  const { id } = await params;

  // 3. Find the document only if it belongs to the logged-in user.
  try {
    const document = await prisma.document.findFirst({
      where: {
        id,
        ownerId: auth.session.sub!,
      },
    });

    // 4. Handle documents that don't exist or aren't owned by this user.
    if (!document) {
      return NextResponse.json(
        { message: "Document not found." },
        { status: 404 }
      );
    }

    // 5. Return the document.
    return NextResponse.json({
      message: "Document retrieved successfully.",
      document,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: RouteContext
) {
  // 1. Verify authentication.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Get the document ID from the URL.
  const { id } = await params;

  // 3. Read the updated information.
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

  // 4. Validate the submitted information.
  if (
    (title !== undefined &&
      (typeof title !== "string" || !title.trim())) ||
    (content !== undefined &&
      (typeof content !== "string" || !content.trim())) ||
    (title === undefined && content === undefined)
  ) {
    return NextResponse.json(
      { message: "Provide a valid title or content to update." },
      { status: 400 }
    );
  }

  // 5. Prepare the fields to update.
  try {
    const data: { title?: string; content?: string } = {};

    if (title !== undefined) {
      data.title = title.trim();
    }

    if (content !== undefined) {
      data.content = content.trim();
    }

    // 6. Update only if the document belongs to this user.
    const result = await prisma.document.updateMany({
      where: {
        id,
        ownerId: auth.session.sub!,
      },
      data,
    });

    // 7. Check whether a document was actually updated.
    if (result.count === 0) {
      return NextResponse.json(
        { message: "Document not found." },
        { status: 404 }
      );
    }

    // 8. Retrieve the updated document.
    const document = await prisma.document.findFirst({
      where: {
        id,
        ownerId: auth.session.sub!,
      },
    });

    return NextResponse.json({
      message: "Document updated successfully.",
      document,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: RouteContext
) {
  // 1. Verify authentication.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Get the document ID from the URL.
  const { id } = await params;

  // 3. Delete only if the document belongs to this user.
  try {
  const result = await prisma.document.deleteMany({
    where: {
      id,
      ownerId: auth.session.sub!,
    },
  });

  // 4. Check whether a document was actually deleted.
  if (result.count === 0) {
    return NextResponse.json(
      { message: "Document not found." },
      { status: 404 }
    );
  }

  // 5. Return a success response.
  return NextResponse.json({
    message: "Document deleted successfully.",
  });
  } catch(error) {
    return handleApiError(error);
  }
}