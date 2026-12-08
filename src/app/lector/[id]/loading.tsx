import React from 'react';

export default function LectorLoading() {
  return (
    <div className="min-h-screen bg-[#F2ECE1] text-[#221C17]">
      <div className="h-14 border-b border-[#E5DAC9] px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-7 w-20 rounded-full bg-[#E5DAC9]/70 animate-pulse" />
          <div className="h-7 w-20 rounded-full bg-[#E5DAC9]/70 animate-pulse" />
        </div>
        <div className="h-7 w-40 rounded-full bg-[#E5DAC9]/70 animate-pulse" />
      </div>
      <div className="max-w-3xl mx-auto px-4 pt-8 pb-16">
        <div className="rounded-[2rem] bg-[#FCF9F4] border border-[#E5DAC9] px-6 sm:px-14 py-12 space-y-6 animate-pulse">
          <div className="h-3 w-36 rounded-full bg-[#E5DAC9]/80" />
          <div className="h-10 w-3/4 rounded-xl bg-[#E5DAC9]/80" />
          <div className="h-px w-full bg-[#E5DAC9]" />
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full rounded bg-[#E5DAC9]/60" />
            <div className="h-4 w-11/12 rounded bg-[#E5DAC9]/60" />
            <div className="h-4 w-5/6 rounded bg-[#E5DAC9]/60" />
            <div className="h-4 w-full rounded bg-[#E5DAC9]/60" />
          </div>
          <div className="h-28 w-full rounded-2xl bg-[#F6F0E6] border border-[#E5DAC9]" />
        </div>
      </div>
    </div>
  );
}
