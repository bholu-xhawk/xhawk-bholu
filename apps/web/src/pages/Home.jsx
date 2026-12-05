import React from 'react';

export default function Home() {
  return (
    <section
      aria-labelledby="signup-snapshot-heading"
      className="relative isolate overflow-hidden rounded-3xl bg-slate-950 px-6 py-10 text-white shadow-2xl shadow-slate-200 sm:px-10 sm:py-14 md:px-14 md:py-16"
    >
      <div
        aria-hidden="true"
        className="absolute -right-16 -top-20 h-48 w-48 rounded-full bg-cyan-400/30 blur-3xl sm:h-64 sm:w-64"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-24 -left-12 h-56 w-56 rounded-full bg-fuchsia-400/20 blur-3xl sm:h-72 sm:w-72"
      />
      <div
        aria-hidden="true"
        className="absolute right-6 top-6 hidden rounded-full border border-white/20 px-4 py-2 text-sm font-semibold text-cyan-100 sm:block"
      >
        0 × 12
      </div>

      <div className="relative max-w-3xl">
        <p className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200">
          2026 signup snapshot
        </p>
        <h1
          id="signup-snapshot-heading"
          className="text-4xl font-black tracking-tight text-white sm:text-5xl md:text-6xl"
        >
          No busiest signup month—yet
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-100 sm:text-xl sm:leading-9">
          As of December 5, every month of 2026 is tied at zero signups. We’re
          ready to celebrate the year’s first.
        </p>
      </div>
    </section>
  );
}
