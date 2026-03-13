"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export function Header() {
  const { data: session, status } = useSession();

  return (
    <header className="border-b bg-background">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link href="/" className="text-lg font-bold">
          CV Editor
        </Link>

        <div className="flex items-center gap-3">
          {status === "loading" ? (
            <div className="h-8 w-8 rounded-full bg-muted animate-pulse" />
          ) : session?.user ? (
            <>
              <Link href="/dashboard">
                <Button variant="ghost" size="sm">
                  Dashboard
                </Button>
              </Link>
              <Link href="/applications">
                <Button variant="ghost" size="sm">
                  Applications
                </Button>
              </Link>
              <Link href="/settings">
                <Button variant="ghost" size="sm">
                  Settings
                </Button>
              </Link>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-sm text-muted-foreground hover:text-foreground"
              >
                Sign out
              </button>
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium hidden sm:inline">
                  {session.user.name}
                </span>
                {session.user.image ? (
                  <img
                    src={session.user.image}
                    alt={session.user.name || "Profile"}
                    className="h-8 w-8 rounded-full"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-medium">
                    {session.user.name?.[0]?.toUpperCase() || "?"}
                  </div>
                )}
              </div>
            </>
          ) : (
            <Button size="sm" onClick={() => signIn("google")}>
              Sign in
            </Button>
          )}
        </div>
      </div>
    </header>
  );
}
