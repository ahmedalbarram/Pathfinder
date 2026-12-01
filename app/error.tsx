"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="seq mx-auto max-w-md py-20 text-center" role="alert">
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <p className="mt-2 text-mute">An unexpected error happened. Your saved progress is safe.</p>
      <button onClick={reset} className="btn mt-6">Try again</button>
    </div>
  );
}
