export default function RegisterPage() {
  return (
    <main>
      <h1>Create an Account</h1>

      <form action="/api/register" method="post">
        <label htmlFor="email">Email Address</label>
        <input
          type="email"
          name="email"
          id="email"
          required
        />

        <label htmlFor="password">Password</label>
        <input
          type="password"
          name="password"
          id="password"
          required
        />

        <button type="submit">Register</button>
      </form>

      <p>
        Already have an account? <a href="/">Log in</a>
      </p>
    </main>
  );
}