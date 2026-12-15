import { cookies } from "next/headers";
import { verifyToken } from "./auth";
import { redirect } from "next/navigation";

export async function getSession () {
    const cookieStore = await cookies();

    const token = cookieStore.get("session")?.value;

    if (!token) {
        return null
    }

    const payload = await verifyToken(token);

    if (!payload || !payload.sub) {
        return null;
    };

    return payload
}

export async function requireSession() {
    const session = await getSession();

    if(!session) {
        redirect("/");
    }

    return session;
}