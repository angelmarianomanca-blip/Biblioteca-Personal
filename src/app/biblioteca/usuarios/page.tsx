import React from 'react';
import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { listarUsuarios } from '@/services/usuarios.service';
import { UsuariosClient } from '@/components/lumen/UsuariosClient';

export const dynamic = 'force-dynamic';

export default async function UsuariosPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.rol !== 'admin') redirect('/biblioteca');

  const res = await listarUsuarios(user, { page: 1, pageSize: 100 });

  return (
    <UsuariosClient initialUsers={res.data} currentUserId={user.id} />
  );
}
