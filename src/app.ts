import Fastify, { type FastifyServerOptions } from 'fastify';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './feature/proposal/types/proposal.types.ts';
import { healthRoutes } from './routes/health.ts';
import { proposalRoutes } from './feature/proposal/routes/proposal.routes.ts';

declare module 'fastify' {
  interface FastifyInstance {
    supabase: SupabaseClient<Database> | null;
  }
}

function createSupabaseClient(): SupabaseClient<Database> | null {
  const url = process.env.SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url && !key) {
    return null;
  }

  if (!url || !key) {
    throw new Error('SUPABASE_URL e SUPABASE_PUBLISHABLE_KEY devem ser configuradas juntas.');
  }

  return createClient<Database>(url, key);
}

export function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify({ logger: true, ...options });

  app.decorate('supabase', createSupabaseClient());
  app.register(healthRoutes);
  app.register(proposalRoutes, { prefix: '/proposals' });

  return app;
}
