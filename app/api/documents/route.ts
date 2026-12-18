
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireApiSession } from "@/lib/api-auth";

export async function POST(request: Request) {
  // 1. Verify that the user is authenticated.
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  // 2. Read the document details sent by the client.
  const body = await request.json();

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
