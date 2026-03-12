'use client';
import { IconBrandHex, IconUser, IconLock } from '@/components/Icons';
// src/app/auth/login/page.tsx
// ─────────────────────────────────────────────────────────────
//  Bernardapp · Página de Login
// ─────────────────────────────────────────────────────────────
import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { signIn } from '@/lib/queries';

const schema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Mínimo 6 caracteres'),
});
type Form = z.infer<typeof schema>;

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get('redirectTo') || '/dashboard';
  const [loading, setLoading] = useState(false);

  const { register, handleSubmit, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: Form) => {
    setLoading(true);
    try {
      await signIn(data.email, data.password);
      toast.success('Bienvenido a Bernardapp');
      router.push(redirectTo);
      router.refresh();
    } catch (err: any) {
      toast.error(err.message === 'Invalid login credentials'
        ? 'Email o contraseña incorrectos'
        : 'Error al iniciar sesión. Intenta de nuevo.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--stone-900)' }}>
      {/* ── LEFT: Branding ── */}
      <div className="hidden lg:flex flex-col justify-between w-[420px] p-10"
        style={{ background: 'linear-gradient(160deg, #1C1917 60%, #292524)' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 40 }}>
            <div style={{ width: 36, height: 36, background: 'var(--amber-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: 18 }}></span>
            </div>
            <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: 'white', letterSpacing: 1.5, textTransform: 'uppercase' }}>
              Bernard<span style={{ color: 'var(--amber-400)' }}>app</span>
            </span>
          </div>
          <h1 style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 38, color: 'white', textTransform: 'uppercase', lineHeight: 1.1, marginBottom: 16 }}>
            Gestión de Maquinaria<br />
            <span style={{ color: 'var(--amber-400)' }}>Pesada</span>
          </h1>
          <p style={{ color: 'var(--stone-400)', fontSize: 14, lineHeight: 1.7, maxWidth: 320 }}>
            Control total de tu flota: inventario, mantenimiento preventivo,
            órdenes de trabajo, telemetría GPS y analítica en tiempo real.
          </p>
        </div>
        {/* Feature list */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {[
            ['', 'Mantenimiento preventivo y correctivo'],
            ['', 'Telemetría GPS en tiempo real'],
            ['', 'Analytics y predicción de fallas'],
            ['', 'App móvil offline para técnicos'],
          ].map(([icon, text]) => (
            <div key={text as string} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span style={{ fontSize: 18 }}>{icon}</span>
              <span style={{ color: 'var(--stone-400)', fontSize: 13 }}>{text as string}</span>
            </div>
          ))}
        </div>
        <div style={{ color: 'var(--stone-600)', fontSize: 11, letterSpacing: 1 }}>
          © 2025 Bernardapp · v1.0
        </div>
      </div>

      {/* ── RIGHT: Login Form ── */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--stone-800)' }}>
        <div style={{ width: '100%', maxWidth: 400 }}>
          {/* Mobile logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32, justifyContent: 'center' }} className="lg:hidden">
            <div style={{ width: 32, height: 32, background: 'var(--amber-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span></span>
            </div>
            <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 20, color: 'white', letterSpacing: 1 }}>BERNARDAPP</span>
          </div>

          <div style={{ background: 'var(--stone-900)', padding: 32 }}>
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--amber-500)', marginBottom: 6 }}>
                Acceso al sistema
              </div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 24, color: 'white', textTransform: 'uppercase' }}>
                Iniciar Sesión
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label className="form-label" style={{ color: 'var(--stone-400)' }}>Email *</label>
                <input
                  {...register('email')}
                  type="email"
                  className="form-input"
                  placeholder="tecnico@empresa.com"
                  style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }}
                  autoComplete="email"
                />
                {errors.email && <div className="form-error">{errors.email.message}</div>}
              </div>

              <div>
                <label className="form-label" style={{ color: 'var(--stone-400)' }}>Contraseña *</label>
                <input
                  {...register('password')}
                  type="password"
                  className="form-input"
                  placeholder="••••••••"
                  style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }}
                  autoComplete="current-password"
                />
                {errors.password && <div className="form-error">{errors.password.message}</div>}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-lg"
                style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}
              >
                {loading ? ' Ingresando...' : '→ Ingresar al Sistema'}
              </button>
            </form>

            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--stone-700)', textAlign: 'center' }}>
              <p style={{ color: 'var(--stone-500)', fontSize: 12 }}>
                ¿Olvidaste tu contraseña?{' '}
                <a href="/auth/reset-password" style={{ color: 'var(--amber-400)', textDecoration: 'none', fontWeight: 600 }}>
                  Recuperar acceso
                </a>
              </p>
            </div>
          </div>

          {/* Demo credentials hint for dev */}
          {process.env.NODE_ENV === 'development' && (
            <div style={{ marginTop: 12, padding: '10px 14px', background: 'rgba(245,158,11,0.1)', border: '1px solid var(--amber-800)', fontSize: 11, color: 'var(--amber-300)', fontFamily: 'var(--font-mono)' }}>
              <div>DEV — Credenciales demo:</div>
              <div>admin@bernardapp.co / demo1234</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
