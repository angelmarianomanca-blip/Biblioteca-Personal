import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { WorkspaceShell } from '@/components/lumen/WorkspaceShell';
import { PerfilClient } from '@/components/lumen/PerfilClient';

export const dynamic = 'force-dynamic';

export default async function PerfilPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const disciplinas = await listarDisciplinas({
    usuarioId: user.id,
    soloActivas: false,
  });

  return (
    <WorkspaceShell user={user} disciplinas={disciplinas}>
      <PerfilClient user={user} />
    </WorkspaceShell>
  );
}
