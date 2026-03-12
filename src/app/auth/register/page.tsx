'use client';
// src/app/auth/register/page.tsx
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';

const schema = z.object({
  full_name:    z.string().min(3, 'Nombre requerido'),
  email:        z.string().email('Email inválido'),
  password:     z.string().min(8, 'Mínimo 8 caracteres'),
  confirm:      z.string(),
  org_name:     z.string().min(3, 'Nombre de empresa requerido'),
  org_nit:      z.string().optional(),
  phone:        z.string().optional(),
}).refine(d => d.password === d.confirm, { message: 'Las contraseñas no coinciden', path: ['confirm'] });

type Form = z.infer<typeof schema>;

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);

  const { register, handleSubmit, trigger, formState: { errors } } = useForm<Form>({
    resolver: zodResolver(schema),
  });

  const nextStep = async () => {
    const ok = await trigger(['full_name', 'email', 'password', 'confirm']);
    if (ok) setStep(2);
  };

  const onSubmit = async (data: Form) => {
    setLoading(true);
    const sb = createClient();
    try {
      // 1. Crear usuario en Supabase Auth
      const { data: authData, error: authErr } = await sb.auth.signUp({
        email: data.email,
        password: data.password,
        options: { data: { full_name: data.full_name } },
      });
      if (authErr) throw authErr;

      // 2. Crear organización
      const { data: org, error: orgErr } = await sb.from('organizations').insert({
        name: data.org_name,
        slug: data.org_name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'),
        nit: data.org_nit,
        country: 'CO',
        plan: 'starter',
        max_equipment: 10,
      }).select().single();
      if (orgErr) throw orgErr;

      // 3. Crear perfil owner
      const { error: profileErr } = await sb.from('profiles').insert({
        id: authData.user!.id,
        org_id: org.id,
        full_name: data.full_name,
        email: data.email,
        phone: data.phone,
        role: 'owner',
      });
      if (profileErr) throw profileErr;

      toast.success('¡Cuenta creada! Revisa tu email para confirmar.');
      router.push('/auth/login');
    } catch (e: any) {
      toast.error(e.message || 'Error al crear cuenta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex" style={{ background: 'var(--stone-900)' }}>
      {/* Branding */}
      <div className="hidden lg:flex flex-col justify-between w-96 p-10" style={{ background: 'linear-gradient(160deg,#1C1917 60%,#292524)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, background: 'var(--amber-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}></div>
          <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 22, color: 'white', letterSpacing: 1.5, textTransform: 'uppercase' }}>
            Bernard<span style={{ color: 'var(--amber-400)' }}>app</span>
          </span>
        </div>
        <div>
          <h1 style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 36, color: 'white', textTransform: 'uppercase', lineHeight: 1.1, marginBottom: 16 }}>
            Comienza a gestionar tu flota <span style={{ color: 'var(--amber-400)' }}>hoy</span>
          </h1>
          <p style={{ color: 'var(--stone-400)', fontSize: 14, lineHeight: 1.7 }}>
            14 días gratis en plan Professional. Sin tarjeta de crédito.
          </p>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[' Hasta 10 equipos en plan Starter', ' Mantenimiento preventivo y correctivo', ' App móvil incluida', ' Soporte por WhatsApp'].map(f => (
            <div key={f} style={{ fontSize: 13, color: 'var(--stone-400)' }}>{f}</div>
          ))}
        </div>
        <div style={{ color: 'var(--stone-600)', fontSize: 11 }}>© 2025 Bernardapp · v1.0</div>
      </div>

      {/* Form */}
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'var(--stone-800)' }}>
        <div style={{ width: '100%', maxWidth: 440 }}>
          {/* Steps indicator */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 28, alignItems: 'center' }}>
            {[1, 2].map(s => (
              <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', background: step >= s ? 'var(--amber-500)' : 'var(--stone-700)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'var(--font-barlow-condensed)', fontWeight: 800, fontSize: 13, color: step >= s ? 'var(--stone-900)' : 'var(--stone-500)', transition: 'all 0.2s' }}>
                  {step > s ? '' : s}
                </div>
                <span style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 11, textTransform: 'uppercase', letterSpacing: 1.5, color: step >= s ? 'var(--amber-400)' : 'var(--stone-600)' }}>
                  {s === 1 ? 'Tu cuenta' : 'Tu empresa'}
                </span>
                {s < 2 && <div style={{ width: 40, height: 1, background: step > s ? 'var(--amber-500)' : 'var(--stone-700)' }} />}
              </div>
            ))}
          </div>

          <div style={{ background: 'var(--stone-900)', padding: 32 }}>
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 700, fontSize: 10, letterSpacing: 3, textTransform: 'uppercase', color: 'var(--amber-500)', marginBottom: 6 }}>
                {step === 1 ? 'Paso 1 de 2' : 'Paso 2 de 2'}
              </div>
              <div style={{ fontFamily: 'var(--font-barlow-condensed)', fontWeight: 900, fontSize: 24, color: 'white', textTransform: 'uppercase' }}>
                {step === 1 ? 'Crear tu cuenta' : 'Tu empresa'}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {step === 1 && (
                <>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Nombre completo *</label>
                    <input {...register('full_name')} className="form-input" placeholder="Juan Pérez"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                    {errors.full_name && <div className="form-error">{errors.full_name.message}</div>}
                  </div>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Email corporativo *</label>
                    <input {...register('email')} type="email" className="form-input" placeholder="juan@empresa.com"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                    {errors.email && <div className="form-error">{errors.email.message}</div>}
                  </div>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Contraseña *</label>
                    <input {...register('password')} type="password" className="form-input" placeholder="Mínimo 8 caracteres"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                    {errors.password && <div className="form-error">{errors.password.message}</div>}
                  </div>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Confirmar contraseña *</label>
                    <input {...register('confirm')} type="password" className="form-input" placeholder="Repite la contraseña"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                    {errors.confirm && <div className="form-error">{errors.confirm.message}</div>}
                  </div>
                  <button type="button" onClick={nextStep} className="btn btn-primary btn-lg" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                    Continuar →
                  </button>
                </>
              )}

              {step === 2 && (
                <>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Nombre de la empresa *</label>
                    <input {...register('org_name')} className="form-input" placeholder="Constructora XYZ S.A.S."
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                    {errors.org_name && <div className="form-error">{errors.org_name.message}</div>}
                  </div>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>NIT</label>
                    <input {...register('org_nit')} className="form-input" placeholder="900.123.456-7"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                  </div>
                  <div>
                    <label className="form-label" style={{ color: 'var(--stone-400)' }}>Teléfono / WhatsApp</label>
                    <input {...register('phone')} className="form-input" placeholder="+57 310 000 0000"
                      style={{ background: 'var(--stone-800)', border: '1px solid var(--stone-700)', color: 'white' }} />
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                    <button type="button" onClick={() => setStep(1)} className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>← Atrás</button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 2, justifyContent: 'center' }} disabled={loading}>
                      {loading ? ' Creando...' : ' Crear Cuenta Gratis'}
                    </button>
                  </div>
                </>
              )}
            </form>

            <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--stone-700)', textAlign: 'center' }}>
              <p style={{ color: 'var(--stone-500)', fontSize: 12 }}>
                ¿Ya tienes cuenta?{' '}
                <a href="/auth/login" style={{ color: 'var(--amber-400)', textDecoration: 'none', fontWeight: 600 }}>Iniciar sesión</a>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
