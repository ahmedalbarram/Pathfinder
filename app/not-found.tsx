import Link from "next/link";

export default function NotFound() {
  return (
    <div className="seq mx-auto max-w-md py-20 text-center">
      <p className="float text-7xl font-extrabold text-brand">404</p>
      <h1 className="mt-4 text-2xl font-extrabold">This page is off the path</h1>
      <p className="mt-2 text-mute">The page you are looking for does not exist.</p>
      <Link href="/" className="btn mt-6">Back to home</Link>
    </div>
  );
}
