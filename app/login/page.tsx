
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      if (isSignUp) {
        const { error, data } = await supabase.auth.signUp({
          email,
          password,
        });

        if (error) throw error;

        if (data.session) {
          router.push("/dashboard");
        } else {
          setMessage("Account created! Please check your email to verify your account.");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        router.push("/dashboard");
      }
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F4F9FD] px-6">
      <div className="w-full max-w-md rounded-3xl border border-[#DCE9F2] bg-white p-8 shadow-lg">
        <a href="/" className="text-sm text-[#769BB9] hover:underline">
          ← Back to Home
        </a>

        <div className="mt-8 text-center">
          <h1 className="font-serif text-4xl font-semibold text-[#344C60]">
            {isSignUp ? "Create Your Account" : "Welcome Back"}
          </h1>

          <p className="mt-3 text-sm leading-7 text-[#71879A]">
            {isSignUp
              ? "Start your IELTS journey with WINTERIELTS."
              : "Your little progress brings you closer to your goal."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block text-sm font-medium text-[#344C60]">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DCE9F2] px-4 py-3 outline-none focus:border-[#769BB9]"
              placeholder="your@email.com"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-[#344C60]">
              Password
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DCE9F2] px-4 py-3 outline-none focus:border-[#769BB9]"
              placeholder="At least 6 characters"
            />
          </div>

          {message && (
            <p className="rounded-xl bg-[#F4F9FD] p-3 text-sm text-[#668DAA]">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#769BB9] py-3 font-semibold text-white transition hover:bg-[#668DAA] disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : isSignUp
                ? "Create Account"
                : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#71879A]">
          {isSignUp
            ? "Already have an account?"
            : "Don't have an account?"}{" "}
          <button
            onClick={() => {
              setIsSignUp(!isSignUp);
              setMessage("");
            }}
            className="font-semibold text-[#668DAA] hover:underline"
          >
            {isSignUp ? "Login" : "Sign Up"}
          </button>
        </p>
      </div>
    </main>
  );
}
