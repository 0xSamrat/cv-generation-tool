"use client";

import { useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Home() {
  const { data: session } = useSession();

  return (
    <div className="min-h-[calc(100vh-3.5rem)] flex items-center justify-center bg-background">
      <div className="max-w-lg text-center space-y-6 p-8">
        <h1 className="text-4xl font-bold">CV Editor</h1>
        <p className="text-muted-foreground text-lg">
          Upload, edit, tailor, and download your CV as a professional
          ATS-optimized PDF.
        </p>
        {session ? (
          <Link href="/dashboard">
            <Button size="lg">Go to Dashboard</Button>
          </Link>
        ) : (
          <Link href="/login">
            <Button size="lg">Get Started</Button>
          </Link>
        )}
      </div>
    </div>
  );
}
