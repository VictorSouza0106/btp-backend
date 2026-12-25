import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database, Proposal, ProposalCreateInput, ProposalUpdateInput } from '../types/proposal.types.ts';

export class SupabaseUnavailableError extends Error {
  constructor() {
    super('Supabase não está configurado.');
    this.name = 'SupabaseUnavailableError';
  }
}

export class ProposalModel {
  private readonly supabase: SupabaseClient<Database> | null;

  constructor(supabase: SupabaseClient<Database> | null) {
    this.supabase = supabase;
  }

  private requireSupabase(): SupabaseClient<Database> {
    if (!this.supabase) {
      throw new SupabaseUnavailableError();
    }

    return this.supabase;
  }

  async findAll(): Promise<Proposal[]> {
    const { data, error } = await this.requireSupabase()
      .from('proposal')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  }

  async findById(id: string): Promise<Proposal | null> {
    const { data, error } = await this.requireSupabase()
      .from('proposal')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async create(input: ProposalCreateInput): Promise<Proposal> {
    const { data, error } = await this.requireSupabase()
      .from('proposal')
      .insert(input)
      .select('*')
      .single();

    if (error) throw error;
    return data;
  }

  async update(id: string, input: ProposalUpdateInput): Promise<Proposal | null> {
    const { data, error } = await this.requireSupabase()
      .from('proposal')
      .update(input)
      .eq('id', id)
      .select('*')
      .maybeSingle();

    if (error) throw error;
    return data;
  }

  async delete(id: string): Promise<boolean> {
    const { data, error } = await this.requireSupabase()
      .from('proposal')
      .delete()
      .eq('id', id)
      .select('id')
      .maybeSingle();

    if (error) throw error;
    return data !== null;
  }
}
