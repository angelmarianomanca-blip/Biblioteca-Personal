'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { UsuarioDTO } from '@/services/usuarios.service';
import type { RolUsuario } from '@/db/schema';
import { formatRelativeDate } from '@/lib/format';
import { useToast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

interface UsuariosClientProps {
  initialUsers: UsuarioDTO[];
  currentUserId: number;
}

export function UsuariosClient({
  initialUsers,
  currentUserId,
}: UsuariosClientProps) {
  const router = useRouter();
  const { showToast } = useToast();

  const [users, setUsers] = useState<UsuarioDTO[]>(initialUsers);
  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState<'todos' | 'admin' | 'lector'>('todos');

  // Crear usuario modal
  const [createOpen, setCreateOpen] = useState(false);
  const [newNombre, setNewNombre] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newRol, setNewRol] = useState<RolUsuario>('lector');
  const [creating, setCreating] = useState(false);

  // Contraseña temporal mostrada una sola vez
  const [tempPasswordModal, setTempPasswordModal] = useState<{
    email: string;
    nombre: string;
    passwordTemporal: string;
  } | null>(null);

  // Confirmación suspender/activar
  const [statusTarget, setStatusTarget] = useState<UsuarioDTO | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (rolFilter !== 'todos' && u.rol !== rolFilter) return false;
      if (
        q &&
        !u.nombre.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, search, rolFilter]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/usuarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: newNombre.trim(),
          email: newEmail.trim(),
          rol: newRol,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        showToast(json.error?.message || 'No se pudo crear el usuario.', 'warn');
        return;
      }
      setUsers((prev) => [json.usuario, ...prev]);
      setCreateOpen(false);
      setNewNombre('');
      setNewEmail('');
      setNewRol('lector');
      setTempPasswordModal({
        email: json.usuario.email,
        nombre: json.usuario.nombre,
        passwordTemporal: json.passwordTemporal,
      });
      showToast(`Usuario «${json.usuario.nombre}» creado.`, 'accent');
      router.refresh();
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleRole(u: UsuarioDTO) {
    const nextRol: RolUsuario = u.rol === 'admin' ? 'lector' : 'admin';
    const res = await fetch(`/api/usuarios/${u.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rol: nextRol }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error?.message || 'No se pudo cambiar el rol.', 'warn');
      return;
    }
    setUsers((prev) => prev.map((x) => (x.id === u.id ? json.usuario : x)));
    showToast(
      `Rol de ${u.nombre} actualizado a ${
        nextRol === 'admin' ? 'Administrador' : 'Lector'
      }.`,
      'accent'
    );
  }

  async function handleConfirmStatus() {
    if (!statusTarget) return;
    const nextActive = !statusTarget.activo;
    const res = await fetch(`/api/usuarios/${statusTarget.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ activo: nextActive }),
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error?.message || 'No se pudo actualizar el estado.', 'warn');
    } else {
      setUsers((prev) =>
        prev.map((x) => (x.id === statusTarget.id ? json.usuario : x))
      );
      showToast(
        `Cuenta de ${statusTarget.nombre} ${
          nextActive ? 'reactivada' : 'suspendida'
        }.`
      );
    }
    setStatusTarget(null);
  }

  async function handleResetPassword(u: UsuarioDTO) {
    const res = await fetch(`/api/usuarios/${u.id}/reset-password`, {
      method: 'POST',
    });
    const json = await res.json();
    if (!res.ok) {
      showToast(json.error?.message || 'No se pudo restablecer la clave.', 'warn');
      return;
    }
    setTempPasswordModal({
      email: u.email,
      nombre: u.nombre,
      passwordTemporal: json.passwordTemporal,
    });
    showToast(`Contraseña temporal generada para ${u.nombre}.`, 'accent');
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
            GOBIERNO DE ACCESOS
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-medium mt-1">
            Usuarios y Permisos
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] text-white text-xs font-semibold transition cursor-pointer w-fit"
        >
          + Nuevo Usuario
        </button>
      </div>

      {/* Búsqueda y filtro */}
      <div className="flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar miembro por nombre o correo..."
          className="flex-1 px-4 py-2.5 rounded-full bg-[#16120E] border border-white/10 text-xs text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
        />
        <select
          value={rolFilter}
          onChange={(e) =>
            setRolFilter(e.target.value as 'todos' | 'admin' | 'lector')
          }
          className="px-4 py-2.5 rounded-full bg-[#16120E] border border-white/10 text-xs text-[#F4EFE6] cursor-pointer"
        >
          <option value="todos">Todos los roles</option>
          <option value="admin">Solo Administradores</option>
          <option value="lector">Solo Lectores</option>
        </select>
      </div>

      {/* Tabla de miembros */}
      <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px] text-sm">
          <thead>
            <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.2em] text-[#857B70]">
              <th className="py-4 px-5">Miembro</th>
              <th className="py-4 px-5">Correo</th>
              <th className="py-4 px-5">Rol</th>
              <th className="py-4 px-5">Estado</th>
              <th className="py-4 px-5">Último acceso</th>
              <th className="py-4 px-5 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((u) => {
              const isSelf = u.id === currentUserId;
              return (
                <tr
                  key={u.id}
                  className="border-b border-white/[0.07] hover:bg-white/[0.02]"
                >
                  <td className="py-4 px-5 font-medium text-[#F4EFE6]">
                    {u.nombre}{' '}
                    {isSelf && (
                      <span className="text-[10px] text-[#E5A962] ml-1">(vos)</span>
                    )}
                  </td>
                  <td className="py-4 px-5 text-[#9A8F82]">{u.email}</td>
                  <td className="py-4 px-5">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                        u.rol === 'admin'
                          ? 'bg-[#D86928]/20 text-[#E78B52]'
                          : 'bg-white/[0.07] text-[#B6ABA0]'
                      }`}
                    >
                      {u.rol === 'admin' ? 'Admin' : 'Lector'}
                    </span>
                  </td>
                  <td
                    className={`py-4 px-5 text-xs ${
                      u.activo ? 'text-emerald-400' : 'text-[#857B70]'
                    }`}
                  >
                    {u.activo ? '● Activo' : '○ Suspendido'}
                  </td>
                  <td className="py-4 px-5 text-xs text-[#857B70]">
                    {formatRelativeDate(u.ultimoAccesoEn)}
                  </td>
                  <td className="py-4 px-5 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      type="button"
                      disabled={isSelf}
                      title={
                        isSelf
                          ? 'Auto-protección: no podés cambiar tu propio rol'
                          : 'Alternar rol'
                      }
                      onClick={() => void handleToggleRole(u)}
                      className="px-3 py-1 rounded-full border border-white/15 text-xs text-[#F4EFE6] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Alternar rol
                    </button>
                    <button
                      type="button"
                      disabled={isSelf}
                      title={
                        isSelf
                          ? 'Auto-protección: no podés suspender tu propia cuenta'
                          : u.activo
                          ? 'Suspender'
                          : 'Activar'
                      }
                      onClick={() => setStatusTarget(u)}
                      className="px-3 py-1 rounded-full border border-white/15 text-xs text-[#B6ABA0] hover:bg-white/10 disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                    >
                      {u.activo ? 'Suspender' : 'Activar'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleResetPassword(u)}
                      className="px-3 py-1 rounded-full border border-[#E5A962]/30 text-xs text-[#E5A962] hover:bg-[#E5A962]/10 cursor-pointer"
                    >
                      Reset clave
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Modal Nuevo Usuario */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
              ALTA DE MIEMBRO
            </p>
            <DialogTitle>Nuevo Usuario</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateUser} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Nombre completo
              </label>
              <input
                type="text"
                required
                value={newNombre}
                onChange={(e) => setNewNombre(e.target.value)}
                placeholder="Ej. Elena Bresson"
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Correo electrónico
              </label>
              <input
                type="email"
                required
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="elena@biblioteca.personal"
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">Rol</label>
              <select
                value={newRol}
                onChange={(e) => setNewRol(e.target.value as RolUsuario)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6]"
              >
                <option value="lector" className="bg-[#16120E]">
                  Lector
                </option>
                <option value="admin" className="bg-[#16120E]">
                  Administrador
                </option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="px-4 py-2 text-xs text-[#B6ABA0] cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {creating ? 'Creando...' : 'Crear cuenta'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Contraseña Temporal (se muestra una sola vez) */}
      <Dialog
        open={tempPasswordModal !== null}
        onOpenChange={(open) => {
          if (!open) setTempPasswordModal(null);
        }}
      >
        <DialogContent className="max-w-md rounded-3xl p-6">
          <DialogHeader>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#E5A962] font-semibold">
              CREDENCIAL TEMPORAL · UNA SOLA EXHIBICIÓN
            </p>
            <DialogTitle>Contraseña generada</DialogTitle>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <p className="text-xs text-[#B6ABA0] leading-relaxed">
              Compartí esta clave temporal con{' '}
              <strong className="text-[#F4EFE6]">
                {tempPasswordModal?.nombre}
              </strong>{' '}
              ({tempPasswordModal?.email}). No volverá a mostrarse.
            </p>
            <div className="rounded-2xl bg-[#100D0A] border border-[#D86928]/40 p-4 flex items-center justify-between gap-3">
              <code className="font-mono-num text-base text-[#E5A962] select-all">
                {tempPasswordModal?.passwordTemporal}
              </code>
              <button
                type="button"
                onClick={() => {
                  if (tempPasswordModal) {
                    void navigator.clipboard?.writeText(
                      tempPasswordModal.passwordTemporal
                    );
                    showToast('Contraseña copiada al portapapeles.', 'accent');
                  }
                }}
                className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs cursor-pointer"
              >
                Copiar
              </button>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setTempPasswordModal(null)}
                className="px-5 py-2 rounded-full bg-[#D86928] text-white text-xs font-semibold cursor-pointer"
              >
                Entendido
              </button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Confirmación AlertDialog suspender/activar */}
      <AlertDialog
        open={statusTarget !== null}
        onOpenChange={(open) => {
          if (!open) setStatusTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.activo
                ? `¿Suspender a ${statusTarget?.nombre}?`
                : `¿Reactivar a ${statusTarget?.nombre}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.activo
                ? 'La revocación es inmediata en el servidor: la cuenta no podrá iniciar sesión ni seguir operando hasta ser reactivada.'
                : 'La cuenta recuperará acceso inmediato al santuario con su rol asignado.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => void handleConfirmStatus()}>
              Confirmar
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
