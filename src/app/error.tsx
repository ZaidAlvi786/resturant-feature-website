"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="themed grid place-items-center p-8 text-center">
      <div><h1 className="h-display text-3xl">Something went wrong</h1><Button variant="primary" className="mt-4" onClick={reset}>Try again</Button></div>
    </main>
  );
}import { Button } from "@/components/ui/Button";

