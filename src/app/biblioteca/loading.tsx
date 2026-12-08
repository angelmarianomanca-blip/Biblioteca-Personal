import React from 'react';

export default function BibliotecaLoading() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2">
        <div className="h-3 w-36 rounded-full bg-white/10" />
        <div className="h-10 w-72 rounded-2xl bg-white/10" />
      </div>
      <div className="h-56 w-full rounded-3xl bg-[#16120E] border border-white/[0.08]" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="h-72 rounded-3xl bg-[#16120E] border border-white/[0.08]" />
        <div className="h-72 rounded-3xl bg-[#16120E] border border-white/[0.08]" />
        <div className="h-72 rounded-3xl bg-[#16120E] border border-white/[0.08]" />
      </div>
    </div>
  );
}
