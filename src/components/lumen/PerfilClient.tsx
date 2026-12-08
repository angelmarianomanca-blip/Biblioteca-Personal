'use client';

import React, { useState } from 'react';
import type { AuthUser } from '@/lib/auth';
import { formatRelativeDate } from '@/lib/format';
import { useToast } from '@/components/ui/toast';

interface PerfilClientProps {
  user: AuthUser;
}

export function PerfilClient({ user }: PerfilClientProps) {
  const { showToast } = useToast();
  const [passwordActual, setPasswordActual] = useState('');
  const [passwordNueva, setPasswordNueva] = useState('');
  const [confirmacion, setConfirmacion] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (passwordNueva.length < 8) {
      setErrorMsg('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (passwordNueva !== confirmacion) {
      setErrorMsg('La confirmación no coincide con la nueva contraseña.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passwordActual, passwordNueva }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error?.message || 'No se pudo cambiar la contraseña.');
        return;
      }
      setPasswordActual('');
      setPasswordNueva('');
      setConfirmacion('');
      showToast('Contraseña actualizada correctamente.', 'accent');
    } catch {
      setErrorMsg('Error de conexión con el servidor.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-8 max-w-3xl">
      <div>
        <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
          IDENTIDAD Y SEGURIDAD
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium mt-1">
          Mi Perfil Editorial
        </h1>
      </div>

      {/* Datos del miembro */}
      <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#857B70]">
            Nombre
          </p>
          <p className="font-editorial text-2xl text-[#F4EFE6] mt-1">
            {user.nombre}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#857B70]">
            Correo registrado
          </p>
          <p className="text-sm text-[#F4EFE6] mt-2">{user.email}</p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#857B70]">
            Rol asignado
          </p>
          <span className="inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold bg-[#D86928]/20 text-[#E78B52]">
            {user.rol === 'admin' ? 'Administrador' : 'Lector'}
          </span>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-[0.2em] text-[#857B70]">
            Último acceso
          </p>
          <p className="text-sm text-[#B6ABA0] mt-2">
            {formatRelativeDate(user.ultimoAccesoEn)}
          </p>
        </div>
      </div>

      {/* Cambio de contraseña */}
      <div className="rounded-3xl bg-[#16120E] border border-white/[0.08] p-6 sm:p-8">
        <p className="text-[10px] uppercase tracking-[0.22em] text-[#D86928] font-semibold">
          CREDENCIALES
        </p>
        <h2 className="font-editorial text-3xl text-[#F4EFE6] mt-1">
          Cambiar contraseña
        </h2>
        <p className="text-xs text-[#B6ABA0] mt-1">
          Validamos tu contraseña actual en el servidor antes de aplicar el nuevo
          hash seguro.
        </p>

        <form onSubmit={handleChangePassword} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs text-[#B6ABA0] mb-1">
              Contraseña actual
            </label>
            <input
              type="password"
              required
              value={passwordActual}
              onChange={(e) => setPasswordActual(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Nueva contraseña (mín. 8 caracteres)
              </label>
              <input
                type="password"
                required
                value={passwordNueva}
                onChange={(e) => setPasswordNueva(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#B6ABA0] mb-1">
                Confirmar nueva contraseña
              </label>
              <input
                type="password"
                required
                value={confirmacion}
                onChange={(e) => setConfirmacion(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-[#100D0A] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
              />
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-[#E57838] bg-[#D86928]/10 border border-[#D86928]/30 rounded-xl px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold transition cursor-pointer"
          >
            {saving ? 'Actualizando...' : 'Actualizar contraseña'}
          </button>
        </form>
      </div>
    </section>
  );
}
