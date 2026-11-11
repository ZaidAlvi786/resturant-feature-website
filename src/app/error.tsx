"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="themed grid place-items-center p-8 text-center">
      <div><h1 className="h-display text-3xl">Something went wrong</h1><button className="btn btn-primary mt-4" onClick={reset}>Try again</button></div>
    </main>
  );
}
