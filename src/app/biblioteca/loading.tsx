import React from 'react';

export default function BibliotecaLoading() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded-full bg-white/10" />
          <div className="h-8 w-56 rounded-xl bg-white/10" />
        </div>
        <div className="h-10 w-36 rounded-full bg-[#D86928]/25" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl bg-[#16120E] border border-white/[0.06]"
          />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-40 rounded-2xl bg-[#16120E] border border-white/[0.06]"
          />
        ))}
      </div>
    </div>
  );
}
