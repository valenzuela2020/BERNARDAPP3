// src/lib/supabase/client.ts
// Cliente Supabase para componentes del lado del CLIENTE (browser)
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}

// ─────────────────────────────────────────────────────────────
// src/lib/supabase/server.ts
// Cliente Supabase para Server Components y Route Handlers
// ─────────────────────────────────────────────────────────────
// import { createServerClient } from '@supabase/ssr';
// import { cookies } from 'next/headers';
//
// export function createServerSupabaseClient() {
//   const cookieStore = cookies();
//   return createServerClient(
//     process.env.NEXT_PUBLIC_SUPABASE_URL!,
//     process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
//     {
//       cookies: {
//         getAll() { return cookieStore.getAll(); },
//         setAll(cookiesToSet) {
//           cookiesToSet.forEach(({ name, value, options }) =>
//             cookieStore.set(name, value, options));
//         },
//       },
//     }
//   );
// }
