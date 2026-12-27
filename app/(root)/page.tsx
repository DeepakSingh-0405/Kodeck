
import Link from "next/link";

export default function LandingPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6">
      <div className="max-w-4xl text-center">
        <h1 className="text-6xl md:text-8xl font-bold tracking-tight text-white">
          Build with AI
        </h1>

        <p className="mt-6 text-lg text-white/70">
          Create apps, websites, and tools directly from your ideas.
        </p>
        <Link
          href="/auth/sign-in"
          className="mt-8 inline-flex rounded-xl bg-white px-6 py-3 text-black font-medium"
        >
          Get Started
        </Link>
      </div>

      <div className="mt-20 flex max-w-6xl gap-6">
        {/* screenshots */}
      </div>
    </main>
  );
}