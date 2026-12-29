export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  tracker: {
    Tables: {
      comments: {
        Row: {
          id: string;
          project_id: string;
          issue_id: string;
          member_id: string | null;
          body: string;
          rule: string | null;
          created_at: string;
          edited_at: string | null;
        };
        Insert: {
          id?: string;
          project_id: string;
          issue_id: string;
          member_id?: string | null;
          body: string;
          rule?: string | null;
          created_at?: string;
          edited_at?: string | null;
        };
        Update: {
          id?: string;
          project_id?: string;
          issue_id?: string;
          member_id?: string | null;
          body?: string;
          rule?: string | null;
          created_at?: string;
          edited_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'comments_issue_id_project_id_fkey';
            columns: ['project_id', 'issue_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'comments_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'comments_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      events: {
        Row: {
          id: number;
          project_id: string;
          issue_id: string;
          member_id: string | null;
          field: string;
          before: Json | null;
          after: Json | null;
          rule: string | null;
          at: string;
        };
        Insert: {
          id?: number;
          project_id: string;
          issue_id: string;
          member_id?: string | null;
          field: string;
          before?: Json | null;
          after?: Json | null;
          rule?: string | null;
          at?: string;
        };
        Update: {
          id?: number;
          project_id?: string;
          issue_id?: string;
          member_id?: string | null;
          field?: string;
          before?: Json | null;
          after?: Json | null;
          rule?: string | null;
          at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'events_issue_id_fkey';
            columns: ['issue_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'events_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      filters: {
        Row: {
          id: string;
          project_id: string;
          user_id: string;
          name: string;
          query: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id?: string;
          name: string;
          query: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string;
          name?: string;
          query?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'filters_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      greeted: {
        Row: {
          user_id: string;
        };
        Insert: {
          user_id: string;
        };
        Update: {
          user_id?: string;
        };
        Relationships: [];
      };
      invites: {
        Row: {
          code: string;
          project_id: string;
          role: 'viewer' | 'member' | 'admin';
          member_id: string | null;
          expires_at: string;
        };
        Insert: {
          code: string;
          project_id: string;
          role: 'viewer' | 'member' | 'admin';
          member_id?: string | null;
          expires_at?: string;
        };
        Update: {
          code?: string;
          project_id?: string;
          role?: 'viewer' | 'member' | 'admin';
          member_id?: string | null;
          expires_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'invites_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'invites_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      issues: {
        Row: {
          id: string;
          project_id: string;
          number: number;
          type: 'epic' | 'story' | 'task' | 'bug';
          title: string;
          description: string;
          status_id: string;
          priority: number;
          assignee_id: string | null;
          reporter_id: string | null;
          epic_id: string | null;
          sprint_id: string | null;
          points: number | null;
          starts_on: string | null;
          due_on: string | null;
          labels: string[];
          checklist: Json;
          rank: number;
          created_at: string;
          updated_at: string;
          done_at: string | null;
        };
        Insert: {
          id?: string;
          project_id: string;
          number: number;
          type?: 'epic' | 'story' | 'task' | 'bug';
          title: string;
          description?: string;
          status_id: string;
          priority?: number;
          assignee_id?: string | null;
          reporter_id?: string | null;
          epic_id?: string | null;
          sprint_id?: string | null;
          points?: number | null;
          starts_on?: string | null;
          due_on?: string | null;
          labels?: string[];
          checklist?: Json;
          rank?: number;
          created_at?: string;
          updated_at?: string;
          done_at?: string | null;
        };
        Update: {
          id?: string;
          project_id?: string;
          number?: number;
          type?: 'epic' | 'story' | 'task' | 'bug';
          title?: string;
          description?: string;
          status_id?: string;
          priority?: number;
          assignee_id?: string | null;
          reporter_id?: string | null;
          epic_id?: string | null;
          sprint_id?: string | null;
          points?: number | null;
          starts_on?: string | null;
          due_on?: string | null;
          labels?: string[];
          checklist?: Json;
          rank?: number;
          created_at?: string;
          updated_at?: string;
          done_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'issues_assignee_id_project_id_fkey';
            columns: ['project_id', 'assignee_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'issues_epic_id_project_id_fkey';
            columns: ['project_id', 'epic_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'issues_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'issues_reporter_id_project_id_fkey';
            columns: ['project_id', 'reporter_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'issues_sprint_id_project_id_fkey';
            columns: ['project_id', 'sprint_id'];
            isOneToOne: false;
            referencedRelation: 'sprints';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'issues_status_id_project_id_fkey';
            columns: ['project_id', 'status_id'];
            isOneToOne: false;
            referencedRelation: 'statuses';
            referencedColumns: ['id', 'project_id'];
          },
        ];
      };
      links: {
        Row: {
          id: string;
          project_id: string;
          from_id: string;
          to_id: string;
          kind: 'blocks' | 'relates' | 'duplicates';
        };
        Insert: {
          id?: string;
          project_id: string;
          from_id: string;
          to_id: string;
          kind: 'blocks' | 'relates' | 'duplicates';
        };
        Update: {
          id?: string;
          project_id?: string;
          from_id?: string;
          to_id?: string;
          kind?: 'blocks' | 'relates' | 'duplicates';
        };
        Relationships: [
          {
            foreignKeyName: 'links_from_id_project_id_fkey';
            columns: ['project_id', 'from_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id', 'project_id'];
          },
          {
            foreignKeyName: 'links_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'links_to_id_project_id_fkey';
            columns: ['project_id', 'to_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id', 'project_id'];
          },
        ];
      };
      members: {
        Row: {
          id: string;
          project_id: string;
          user_id: string | null;
          name: string;
          color: number;
          role: 'viewer' | 'member' | 'admin' | 'owner';
          is_gone: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          user_id?: string | null;
          name: string;
          color?: number;
          role?: 'viewer' | 'member' | 'admin' | 'owner';
          is_gone?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          user_id?: string | null;
          name?: string;
          color?: number;
          role?: 'viewer' | 'member' | 'admin' | 'owner';
          is_gone?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'members_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      notices: {
        Row: {
          id: number;
          user_id: string;
          project_id: string;
          issue_id: string;
          member_id: string | null;
          kind: 'assigned' | 'mentioned' | 'commented' | 'status';
          text: string;
          is_read: boolean;
          at: string;
        };
        Insert: {
          id?: number;
          user_id: string;
          project_id: string;
          issue_id: string;
          member_id?: string | null;
          kind: 'assigned' | 'mentioned' | 'commented' | 'status';
          text?: string;
          is_read?: boolean;
          at?: string;
        };
        Update: {
          id?: number;
          user_id?: string;
          project_id?: string;
          issue_id?: string;
          member_id?: string | null;
          kind?: 'assigned' | 'mentioned' | 'commented' | 'status';
          text?: string;
          is_read?: boolean;
          at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notices_issue_id_fkey';
            columns: ['issue_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notices_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notices_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      projects: {
        Row: {
          id: string;
          key: string;
          name: string;
          about: string;
          next_number: number;
          is_sample: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          key: string;
          name: string;
          about?: string;
          next_number?: number;
          is_sample?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          key?: string;
          name?: string;
          about?: string;
          next_number?: number;
          is_sample?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      rules: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          is_on: boolean;
          cause: Json;
          effect: Json;
          runs: number;
          ran_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          is_on?: boolean;
          cause: Json;
          effect: Json;
          runs?: number;
          ran_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          name?: string;
          is_on?: boolean;
          cause?: Json;
          effect?: Json;
          runs?: number;
          ran_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rules_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      sprints: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          goal: string;
          state: 'planned' | 'active' | 'done';
          starts_on: string | null;
          ends_on: string | null;
          committed: number | null;
          completed: number | null;
          closed_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          goal?: string;
          state?: 'planned' | 'active' | 'done';
          starts_on?: string | null;
          ends_on?: string | null;
          committed?: number | null;
          completed?: number | null;
          closed_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          project_id?: string;
          name?: string;
          goal?: string;
          state?: 'planned' | 'active' | 'done';
          starts_on?: string | null;
          ends_on?: string | null;
          committed?: number | null;
          completed?: number | null;
          closed_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'sprints_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      statuses: {
        Row: {
          id: string;
          project_id: string;
          name: string;
          category: 'todo' | 'doing' | 'done';
          wip: number | null;
          position: number;
        };
        Insert: {
          id?: string;
          project_id: string;
          name: string;
          category: 'todo' | 'doing' | 'done';
          wip?: number | null;
          position?: number;
        };
        Update: {
          id?: string;
          project_id?: string;
          name?: string;
          category?: 'todo' | 'doing' | 'done';
          wip?: number | null;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'statuses_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
      watchers: {
        Row: {
          issue_id: string;
          member_id: string;
          project_id: string;
        };
        Insert: {
          issue_id: string;
          member_id: string;
          project_id: string;
        };
        Update: {
          issue_id?: string;
          member_id?: string;
          project_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'watchers_issue_id_fkey';
            columns: ['issue_id'];
            isOneToOne: false;
            referencedRelation: 'issues';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'watchers_member_id_fkey';
            columns: ['member_id'];
            isOneToOne: false;
            referencedRelation: 'members';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'watchers_project_id_fkey';
            columns: ['project_id'];
            isOneToOne: false;
            referencedRelation: 'projects';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      add_comment: {
        Args: { p_issue: string; p_body: string };
        Returns: undefined;
      };
      add_member: {
        Args: { p_project: string; p_name: string };
        Returns: undefined;
      };
      can: {
        Args: { p_project: string; p_role: string };
        Returns: boolean;
      };
      change_issues: {
        Args: { p_ids: string[]; p_changes: Json };
        Returns: undefined;
      };
      change_member: {
        Args: { p_id: string; p_name?: string; p_role?: string; p_is_gone?: boolean };
        Returns: undefined;
      };
      create_issue: {
        Args: { p_project: string; p_fields: Json };
        Returns: number;
      };
      create_project: {
        Args: { p_name: string; p_key: string; p_steps: string[] };
        Returns: string;
      };
      delete_issues: {
        Args: { p_ids: string[] };
        Returns: undefined;
      };
      end_sprint: {
        Args: { p_id: string; p_to: string };
        Returns: undefined;
      };
      home: {
        Args: never;
        Returns: Json;
      };
      invite: {
        Args: { p_project: string; p_role: string; p_member?: string };
        Returns: string;
      };
      join_project: {
        Args: { p_code: string };
        Returns: string;
      };
      list_ok: {
        Args: { p: Json };
        Returns: boolean;
      };
      me_in: {
        Args: { p_project: string };
        Returns: string;
      };
      move_issue: {
        Args: { p_id: string; p_after: string; p_before: string; p_changes?: Json };
        Returns: undefined;
      };
      peek: {
        Args: { p_code: string };
        Returns: Json;
      };
      remove_status: {
        Args: { p_id: string; p_to: string };
        Returns: undefined;
      };
      start: {
        Args: { p_lang: string };
        Returns: undefined;
      };
      start_sprint: {
        Args: { p_id: string; p_ends: string };
        Returns: undefined;
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
