import { Suspense } from "react";
import { getSession, requireSession } from "@/lib/session";
import { redirect } from "next/navigation";

async function DashboardContent() {
  const session = await requireSession();

  return (
    <>
      <h1>Welcome to your Dashboard</h1>
      <p>You are successfully logged in!</p>
      <p>User ID: {session.sub}</p>
    </>
  );
}

export default function DashboardPage() {
  return (
    <main>
      <Suspense fallback={<p>Loading Dashboard...</p>}>
        <DashboardContent />
      </Suspense>
      <form action="/api/logout" method="POST">
        <button type="submit">Logout</button>
      </form>
    </main>
  );
}