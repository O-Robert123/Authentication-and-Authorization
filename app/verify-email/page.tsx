"use client";

import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function VerifyEmailContent() {
    const searchParams = useSearchParams();
    const token = searchParams.get("token");

    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleVerification() {
        setLoading(true);
        setMessage("");

        try {
            const response = await fetch("/api/verify-email", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ token })
            });

            const data = await response.json();

            setMessage(data.message);
        } catch {
            setMessage("Something went wrong. Please try again.");
        } finally {
            setLoading(false);
        }
    }

    if (!token) {
        return <p>Invalid verification link.</p>;
    }

    return (
        <main>
            <h1>Verify your email</h1>

            <p>Click the button below to verify your email address.</p>

            <button
                onClick={handleVerification}
                disabled={loading}
            >
                {loading ? "Verifying..." : "Verify Email"}
            </button>

            {message && <p>{message}</p>}
        </main>
    );
}

export default function VerifyEmailPage() {
    return (
        <Suspense fallback={<p>Loading verification page...</p>}>
            <VerifyEmailContent />
        </Suspense>
    );
}