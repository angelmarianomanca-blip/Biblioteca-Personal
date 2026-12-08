'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/components/ui/toast';

interface LoginClientProps {
  allowDemoLogin: boolean;
}

export function LoginClient({ allowDemoLogin }: LoginClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const nextPath = searchParams.get('next') || '/biblioteca';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailErr, setEmailErr] = useState<string | null>(null);
  const [passErr, setPassErr] = useState<string | null>(null);
  const [serverErr, setServerErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function doLogin(targetEmail: string, targetPassword: string) {
    setEmailErr(null);
    setPassErr(null);
    setServerErr(null);

    const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail.trim());
    const validPass = targetPassword.length >= 4;
    if (!validEmail) setEmailErr('Ingresá un correo válido (ej. laura@biblioteca.personal).');
    if (!validPass) setPassErr('Ingresá al menos 4 caracteres.');
    if (!validEmail || !validPass) return;

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: targetEmail.trim(),
          password: targetPassword,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerErr(
          json.error?.message ||
            'Credenciales incorrectas o cuenta suspendida.'
        );
        return;
      }

      const u = json.usuario;
      showToast(
        `Bienvenido al Santuario, ${u.nombre} (${
          u.rol === 'admin' ? 'Administrador' : 'Lector'
        }).`,
        'accent'
      );
      router.push(nextPath.startsWith('/') ? nextPath : '/biblioteca');
      router.refresh();
    } catch {
      setServerErr('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void doLogin(email, password);
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#100D0A] text-[#F4EFE6]">
      {/* Izquierda: Fotografía arquitectónica + cita editorial */}
      <div className="hidden lg:flex lg:col-span-6 relative overflow-hidden p-12 flex-col justify-between">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/scenes/scene-05.jpg"
          alt="Santuario nocturno Biblioteca"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#100D0A] via-[#100D0A]/45 to-[#100D0A]/60" />

        <Link
          href="/"
          className="relative z-10 flex items-center gap-2.5 w-fit group"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#D86928]" />
          <span className="text-sm font-semibold tracking-[0.24em] uppercase">Biblioteca</span>
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="font-editorial italic text-4xl leading-snug text-[#F4EFE6]">
            «Ordenar una biblioteca es ejercer, de manera callada y modesta, el
            arte de la crítica.»
          </p>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#E5A962] mt-4">
            Santuario Privado · Acceso por Rol
          </p>
        </div>
      </div>

      {/* Derecha: Puerta de acceso */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-[#13100C]">
        <div>
          <Link
            href="/"
            className="text-xs text-[#B6ABA0] hover:text-[#F4EFE6] transition"
          >
            ← Volver al recorrido arquitectónico
          </Link>
        </div>

        <div className="w-full max-w-md mx-auto my-10">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
            PUERTA DE ACCESO
          </p>
          <h1 className="font-editorial text-5xl font-medium mt-2">
            Entrar al Santuario
          </h1>
          <p className="text-sm text-[#B6ABA0] mt-2">
            Ingresá tus credenciales verificadas por rol
            {allowDemoLogin
              ? ' o utilizá un acceso de demostración inmediata.'
              : '.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-xs font-medium text-[#B6ABA0] mb-1.5"
              >
                Correo institucional o personal
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="laura@biblioteca.personal"
                className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
              />
              {emailErr && (
                <p className="text-xs text-[#E57838] mt-1">{emailErr}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="login-pass"
                className="block text-xs font-medium text-[#B6ABA0] mb-1.5"
              >
                Contraseña
              </label>
              <input
                id="login-pass"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
              />
              {passErr && (
                <p className="text-xs text-[#E57838] mt-1">{passErr}</p>
              )}
            </div>

            {serverErr && (
              <div className="rounded-xl border border-[#D86928]/40 bg-[#D86928]/10 px-4 py-3 text-xs text-[#F4EFE6]">
                {serverErr}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest transition cursor-pointer"
            >
              {loading ? 'Verificando...' : 'Iniciar Sesión'}
            </button>
          </form>

          {allowDemoLogin && (
            <div className="mt-8 pt-6 border-t border-white/10">
              <p className="text-[11px] uppercase tracking-[0.2em] text-[#857B70] text-center mb-3">
                Demostración inmediata (sesión real)
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void doLogin('laura@biblioteca.personal', 'BibliotecaAdmin2026!')
                  }
                  className="px-4 py-3 rounded-xl bg-[#D86928]/15 hover:bg-[#D86928] border border-[#D86928]/40 text-xs font-semibold text-[#F4EFE6] transition cursor-pointer disabled:opacity-50"
                >
                  Laura Méndez · Admin
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() =>
                    void doLogin('pablo@biblioteca.personal', 'BibliotecaLector2026!')
                  }
                  className="px-4 py-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-[#F4EFE6] transition cursor-pointer disabled:opacity-50"
                >
                  Pablo Ruiz · Lector
                </button>
              </div>
            </div>
          )}
        </div>

        <p className="text-[11px] text-[#857B70]">
          Biblioteca · Santuario Editorial Digital
        </p>
      </div>
    </div>
  );
}
