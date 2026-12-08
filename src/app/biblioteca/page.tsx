import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { obtenerSantuario } from '@/services/santuario.service';
import { listarDisciplinas } from '@/services/disciplinas.service';
import { SantuarioInicioClient } from '@/components/lumen/SantuarioInicioClient';

export const dynamic = 'force-dynamic';

export default async function BibliotecaHomePage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  const [santuario, disciplinas] = await Promise.all([
    obtenerSantuario(user),
    listarDisciplinas({ usuarioId: user.id, soloActivas: false }),
  ]);

  return <SantuarioInicioClient santuario={santuario} disciplinas={disciplinas} />;
}
