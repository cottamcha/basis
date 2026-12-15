import Link from "next/link";
export default function Missing() {
  return (
    <section className="panel">
      <h1>404 · Page unavailable</h1>
      <p>This page could not be found.</p>
      <Link href="/tools">Browse all tools →</Link>
    </section>
  );
}
