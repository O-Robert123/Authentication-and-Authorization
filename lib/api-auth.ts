
import { NextResponse } from "next/server";
import { getSession } from "./session";

export async function requireApiSession() {
  const session = await getSession();

  if (!session) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { message: "Authentication required" },
        { status: 401 }
      ),
    };
  }

  return {
    ok: true as const,
    session,
  };
}
