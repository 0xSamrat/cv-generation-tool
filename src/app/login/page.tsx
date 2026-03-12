"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";

function LoginForm() {
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/app/editor";

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="max-w-sm w-full space-y-6 p-8 border rounded-lg">
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-bold">CV Editor</h1>
          <p className="text-sm text-muted-foreground">
            Sign in to create, edit, and tailor your CV
          </p>
        </div>
        <Button
          className="w-full"
          size="lg"
          onClick={() => signIn("google", { callbackUrl })}
        >
          Continue with Google
        </Button>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
