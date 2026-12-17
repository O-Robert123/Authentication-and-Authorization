
import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/api-auth";

export async function GET() {
  const auth = await requireApiSession();

  if (!auth.ok) {
    return auth.response;
  }

  return NextResponse.json({
    message: "You are authenticated!",
    userId: auth.session.sub,
  });
}
