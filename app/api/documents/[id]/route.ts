
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/api-auth";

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
}
