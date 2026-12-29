import type { Metadata } from "next";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Create account — Invoice Tracker",
};

export default function SignupPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-surface px-6 py-20">
      <AuthForm mode="signup" />
    </main>
  );
}
