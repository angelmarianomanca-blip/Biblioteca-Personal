import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { DisciplinasClient } from '@/components/lumen/DisciplinasClient';

export const dynamic = 'force-dynamic';

export default async function DisciplinasPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const isAdmin = user.rol === 'admin';
  const disciplinas = await listarDisciplinas({ soloActivas: !isAdmin });

  return (
    <DisciplinasClient initialDisciplinas={disciplinas} isAdmin={isAdmin} />
  );
}
