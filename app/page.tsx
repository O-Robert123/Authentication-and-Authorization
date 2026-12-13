"use client";

export default function LoginPage() {
  return (
    <main>
      <h1>Login Page</h1>
      <form action="/api/login" method="post">
        <label htmlFor="email">Email Address</label>
        <input type="email" name="email" id="email" required />

        <label htmlFor="password">Password</label>
        <input type="password" name="password" id="password" required />

        <button type="submit">Log In</button>
        <p>
          Don't have an account? <a href="/register">Register</a>
        </p>
      </form>
    </main>
  );
}
