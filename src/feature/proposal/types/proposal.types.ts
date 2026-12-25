export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Proposal = {
  id: string;
  created_at: string;
  customer: string;
  plans: Json | null;
  url: string | null;
  task: number | null;
  event_type: string | null;
}

export type ProposalInsert = {
  id?: string;
  created_at?: string;
  customer?: string;
  plans?: Json | null;
  url?: string | null;
  task?: number | null;
  event_type?: string | null;
}

export type ProposalUpdate = Partial<ProposalInsert>;
export type ProposalCreateInput = Omit<ProposalInsert, 'id' | 'created_at'>;
export type ProposalUpdateInput = Partial<ProposalCreateInput>;

export interface Database {
  public: {
    Tables: {
      proposal: {
        Row: Proposal;
        Insert: ProposalInsert;
        Update: ProposalUpdate;
        Relationships: [
          {
            foreignKeyName: 'proposal_task_fkey';
            columns: ['task'];
            isOneToOne: false;
            referencedRelation: 'task';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'proposal_event_type_fkey';
            columns: ['event_type'];
            isOneToOne: false;
            referencedRelation: 'event_type';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
