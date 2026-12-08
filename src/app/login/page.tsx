import React, { Suspense } from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { LoginClient } from '@/components/lumen/LoginClient';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect('/biblioteca');
  }

  const allowDemoLogin =
    process.env.NEXT_PUBLIC_ALLOW_DEMO_LOGIN !== 'false';

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#100D0A] flex items-center justify-center text-xs text-[#857B70]">
          Abriendo puerta del santuario...
        </div>
      }
    >
      <LoginClient allowDemoLogin={allowDemoLogin} />
    </Suspense>
  );
}
