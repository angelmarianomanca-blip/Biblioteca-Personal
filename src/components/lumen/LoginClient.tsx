'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/components/ui/toast';

type AuthMode = 'login' | 'register' | 'recover';

export function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const initialTab = searchParams.get('modo');
  const nextPath = searchParams.get('next') || '/biblioteca';

  const [mode, setMode] = useState<AuthMode>(
    initialTab === 'register'
      ? 'register'
      : initialTab === 'recover'
      ? 'recover'
      : 'login'
  );

  // Login state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Register state
  const [regNombre, setRegNombre] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPass, setRegPass] = useState('');
  const [regPassConfirm, setRegPassConfirm] = useState('');

  // Recover password state
  const [recStep, setRecStep] = useState<1 | 2>(1);
  const [recEmail, setRecEmail] = useState('');
  const [recCode, setRecCode] = useState('');
  const [recNewPass, setRecNewPass] = useState('');
  const [recInfo, setRecInfo] = useState<string | null>(null);
  const [recGeneratedCode, setRecGeneratedCode] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function switchMode(next: AuthMode) {
    setMode(next);
    setErrorMsg(null);
    setRecInfo(null);
    setRecGeneratedCode(null);
    if (next === 'recover') setRecStep(1);
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setErrorMsg('Ingresá un correo electrónico válido.');
      return;
    }
    if (password.length < 4) {
      setErrorMsg('Ingresá tu contraseña.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(
          json.error?.message || 'Correo o contraseña incorrectos.'
        );
        return;
      }

      showToast(`Bienvenido a tu biblioteca, ${json.usuario.nombre}.`, 'accent');
      router.push(nextPath.startsWith('/') ? nextPath : '/biblioteca');
      router.refresh();
    } catch {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (regNombre.trim().length < 2) {
      setErrorMsg('Ingresá tu nombre (mínimo 2 caracteres).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim())) {
      setErrorMsg('Ingresá un correo electrónico válido.');
      return;
    }
    if (regPass.length < 8) {
      setErrorMsg('La contraseña debe tener al menos 8 caracteres.');
      return;
    }
    if (regPass !== regPassConfirm) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nombre: regNombre.trim(),
          email: regEmail.trim(),
          password: regPass,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error?.message || 'No se pudo crear la cuenta.');
        return;
      }

      showToast(
        `Cuenta creada con éxito. Tu biblioteca privada está lista, ${json.usuario.nombre}.`,
        'accent'
      );
      router.push('/biblioteca');
      router.refresh();
    } catch {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestRecovery(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setRecInfo(null);
    setRecGeneratedCode(null);

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recEmail.trim())) {
      setErrorMsg('Ingresá el correo de tu cuenta.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: recEmail.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error?.message || 'No pudimos generar el código.');
        return;
      }

      setRecInfo(json.mensaje);
      if (json.codigoRecuperacion) {
        setRecGeneratedCode(json.codigoRecuperacion);
        setRecCode(json.codigoRecuperacion);
      }
      setRecStep(2);
    } catch {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirmRecovery(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    if (!/^\d{6}$/.test(recCode.trim())) {
      setErrorMsg('Ingresá el código numérico de 6 dígitos.');
      return;
    }
    if (recNewPass.length < 8) {
      setErrorMsg('La nueva contraseña debe tener al menos 8 caracteres.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: recEmail.trim(),
          codigo: recCode.trim(),
          passwordNueva: recNewPass,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error?.message || 'No se pudo restablecer la contraseña.');
        return;
      }

      showToast('Contraseña actualizada. Ya podés iniciar sesión.', 'accent');
      setEmail(recEmail.trim());
      setPassword('');
      setRecNewPass('');
      setRecCode('');
      switchMode('login');
    } catch {
      setErrorMsg('No se pudo conectar con el servidor.');
    } finally {
      setLoading(false);
    }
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

        <Link href="/" className="relative z-10 flex items-center gap-2.5 w-fit">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D86928]" />
          <span className="text-sm font-semibold tracking-[0.24em] uppercase">
            Biblioteca
          </span>
        </Link>

        <div className="relative z-10 max-w-md">
          <p className="font-editorial italic text-4xl leading-snug text-[#F4EFE6]">
            «Ordenar una biblioteca es ejercer, de manera callada y modesta, el
            arte de la crítica.»
          </p>
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#E5A962] mt-4">
            Tu Espacio Privado de Lectura
          </p>
        </div>
      </div>

      {/* Derecha: Puerta de acceso (Iniciar Sesión / Crear Cuenta / Recuperar) */}
      <div className="lg:col-span-6 flex flex-col justify-between p-6 sm:p-12 lg:p-16 bg-[#13100C]">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="text-xs text-[#B6ABA0] hover:text-[#F4EFE6] transition"
          >
            ← Inicio
          </Link>

          <div className="p-1 rounded-full bg-white/[0.04] border border-white/10 flex items-center text-xs">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[#D86928] text-white font-semibold'
                  : 'text-[#B6ABA0] hover:text-white'
              }`}
            >
              Ingresar
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-[#D86928] text-white font-semibold'
                  : 'text-[#B6ABA0] hover:text-white'
              }`}
            >
              Crear cuenta
            </button>
          </div>
        </div>

        <div className="w-full max-w-md mx-auto my-10">
          {/* MODO 1: INICIAR SESIÓN */}
          {mode === 'login' && (
            <>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
                PUERTA DE ACCESO
              </p>
              <h1 className="font-editorial text-5xl font-medium mt-2">
                Entrar a tu Biblioteca
              </h1>
              <p className="text-sm text-[#B6ABA0] mt-2">
                Ingresá con tu cuenta para acceder a tus libros, disciplinas,
                progreso y notas privadas.
              </p>

              <form onSubmit={handleLogin} className="mt-8 space-y-4" noValidate>
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-medium text-[#B6ABA0] mb-1.5"
                  >
                    Correo electrónico
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="login-pass"
                      className="block text-xs font-medium text-[#B6ABA0]"
                    >
                      Contraseña
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setRecEmail(email);
                        switchMode('recover');
                      }}
                      className="text-[11px] text-[#E5A962] hover:underline cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                  <input
                    id="login-pass"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-[#D86928]/40 bg-[#D86928]/10 px-4 py-3 text-xs text-[#F4EFE6]">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest transition cursor-pointer"
                >
                  {loading ? 'Ingresando...' : 'Iniciar Sesión'}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-[#857B70]">
                ¿Todavía no tenés tu biblioteca?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-[#E5A962] font-semibold hover:underline cursor-pointer"
                >
                  Crear cuenta gratis
                </button>
              </p>
            </>
          )}

          {/* MODO 2: CREAR CUENTA */}
          {mode === 'register' && (
            <>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
                NUEVA BIBLIOTECA PRIVADA
              </p>
              <h1 className="font-editorial text-5xl font-medium mt-2">
                Crear tu cuenta
              </h1>
              <p className="text-sm text-[#B6ABA0] mt-2">
                Cada cuenta dispone de su propia biblioteca personal, disciplinas
                y lecturas privadas.
              </p>

              <form onSubmit={handleRegister} className="mt-7 space-y-4" noValidate>
                <div>
                  <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                    Nombre completo
                  </label>
                  <input
                    type="text"
                    value={regNombre}
                    onChange={(e) => setRegNombre(e.target.value)}
                    placeholder="Ej. Mariano Manca"
                    className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                    Correo electrónico
                  </label>
                  <input
                    type="email"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="tu@correo.com"
                    className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                      Contraseña (mín. 8)
                    </label>
                    <input
                      type="password"
                      value={regPass}
                      onChange={(e) => setRegPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                      Repetir contraseña
                    </label>
                    <input
                      type="password"
                      value={regPassConfirm}
                      onChange={(e) => setRegPassConfirm(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                    />
                  </div>
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-[#D86928]/40 bg-[#D86928]/10 px-4 py-3 text-xs text-[#F4EFE6]">
                    {errorMsg}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest transition cursor-pointer"
                >
                  {loading ? 'Creando biblioteca...' : 'Crear mi cuenta'}
                </button>
              </form>

              <p className="mt-6 text-center text-xs text-[#857B70]">
                ¿Ya tenés cuenta?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#E5A962] font-semibold hover:underline cursor-pointer"
                >
                  Iniciar sesión
                </button>
              </p>
            </>
          )}

          {/* MODO 3: RECUPERAR CONTRASEÑA */}
          {mode === 'recover' && (
            <>
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#D86928] font-semibold">
                RECUPERACIÓN DE ACCESO
              </p>
              <h1 className="font-editorial text-5xl font-medium mt-2">
                Recuperar contraseña
              </h1>
              <p className="text-sm text-[#B6ABA0] mt-2">
                {recStep === 1
                  ? 'Ingresá tu correo electrónico para generar un código de recuperación de 6 dígitos.'
                  : 'Ingresá el código de 6 dígitos y definí tu nueva contraseña.'}
              </p>

              {recStep === 1 ? (
                <form
                  onSubmit={handleRequestRecovery}
                  className="mt-7 space-y-4"
                  noValidate
                >
                  <div>
                    <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                      Correo de tu cuenta
                    </label>
                    <input
                      type="email"
                      value={recEmail}
                      onChange={(e) => setRecEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] placeholder-[#857B70] focus:outline-none focus:border-[#D86928]"
                    />
                  </div>

                  {errorMsg && (
                    <div className="rounded-xl border border-[#D86928]/40 bg-[#D86928]/10 px-4 py-3 text-xs text-[#F4EFE6]">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest transition cursor-pointer"
                  >
                    {loading ? 'Generando código...' : 'Generar código de recuperación'}
                  </button>
                </form>
              ) : (
                <form
                  onSubmit={handleConfirmRecovery}
                  className="mt-7 space-y-4"
                  noValidate
                >
                  {recInfo && (
                    <div className="rounded-xl border border-[#E5A962]/35 bg-[#E5A962]/10 px-4 py-3 text-xs text-[#F4EFE6] space-y-1.5">
                      <p>{recInfo}</p>
                      {recGeneratedCode && (
                        <p className="font-mono-num text-base text-[#E5A962] tracking-[0.25em] font-semibold">
                          Código: {recGeneratedCode}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                      Código de 6 dígitos
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={recCode}
                      onChange={(e) => setRecCode(e.target.value.replace(/\D/g, ''))}
                      placeholder="000000"
                      className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm font-mono-num tracking-[0.25em] text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#B6ABA0] mb-1.5">
                      Nueva contraseña (mín. 8 caracteres)
                    </label>
                    <input
                      type="password"
                      value={recNewPass}
                      onChange={(e) => setRecNewPass(e.target.value)}
                      placeholder="••••••••"
                      className="w-full px-4 py-3 rounded-xl bg-[#1B1611] border border-white/10 text-sm text-[#F4EFE6] focus:outline-none focus:border-[#D86928]"
                    />
                  </div>

                  {errorMsg && (
                    <div className="rounded-xl border border-[#D86928]/40 bg-[#D86928]/10 px-4 py-3 text-xs text-[#F4EFE6]">
                      {errorMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-3.5 rounded-full bg-[#D86928] hover:bg-[#E57838] disabled:opacity-50 text-white text-xs font-semibold uppercase tracking-widest transition cursor-pointer"
                  >
                    {loading ? 'Actualizando...' : 'Guardar nueva contraseña'}
                  </button>
                </form>
              )}

              <p className="mt-6 text-center text-xs text-[#857B70]">
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-[#E5A962] font-semibold hover:underline cursor-pointer"
                >
                  ← Volver a Iniciar Sesión
                </button>
              </p>
            </>
          )}
        </div>

        <p className="text-[11px] text-[#857B70]">
          Biblioteca · Santuario Editorial Digital
        </p>
      </div>
    </div>
  );
}
