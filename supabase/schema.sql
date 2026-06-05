create table if not exists public.brie_profiles (
  workspace_id text primary key,
  user_email text not null,
  user_name text not null,
  brand_name text not null,
  brand_voice text,
  plan_name text not null,
  niche text not null,
  audience text not null,
  goal text not null,
  pillars jsonb not null default '[]'::jsonb,
  platforms jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brie_profiles
  add column if not exists brand_voice text;

create table if not exists public.brie_calendar_entries (
  id bigint generated always as identity primary key,
  workspace_id text not null references public.brie_profiles(workspace_id) on delete cascade,
  title text not null,
  hook text not null,
  script text not null default '',
  caption text not null,
  format text not null,
  platform text not null,
  hashtags jsonb not null default '[]'::jsonb,
  pillar text not null,
  scheduled_at timestamptz not null,
  status text not null default 'scheduled',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.brie_calendar_entries
  add column if not exists script text not null default '';

create index if not exists brie_calendar_entries_workspace_scheduled_idx
  on public.brie_calendar_entries (workspace_id, scheduled_at);

create table if not exists public.brie_integrations (
  id bigint generated always as identity primary key,
  workspace_id text not null references public.brie_profiles(workspace_id) on delete cascade,
  provider text not null,
  access_token text not null,
  refresh_token text,
  notion_workspace_id text,
  notion_database_id text,
  google_calendar_id text,
  is_active boolean default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(workspace_id, provider)
);

alter table public.brie_integrations
  add column if not exists google_calendar_id text;

create table if not exists public.brie_calendar_syncs (
  id bigint generated always as identity primary key,
  calendar_entry_id bigint not null references public.brie_calendar_entries(id) on delete cascade,
  provider text not null,
  external_id text not null,
  synced_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(calendar_entry_id, provider)
);

-- Create indexes for performance
create index if not exists brie_integrations_workspace_idx
  on public.brie_integrations (workspace_id);
create index if not exists brie_calendar_syncs_entry_idx
  on public.brie_calendar_syncs (calendar_entry_id);

create table if not exists public.brie_chat_sessions (
  id bigint generated always as identity primary key,
  workspace_id text not null references public.brie_profiles(workspace_id) on delete cascade,
  title text not null default 'New chat',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.brie_chat_messages (
  id bigint generated always as identity primary key,
  session_id bigint not null references public.brie_chat_sessions(id) on delete cascade,
  role text not null,
  content text not null,
  created_at timestamptz not null default now()
);

create index if not exists brie_chat_sessions_workspace_updated_idx
  on public.brie_chat_sessions (workspace_id, updated_at desc);

create index if not exists brie_chat_messages_session_created_idx
  on public.brie_chat_messages (session_id, created_at asc);

-- Enable Row Level Security
alter table public.brie_profiles enable row level security;
alter table public.brie_calendar_entries enable row level security;
alter table public.brie_integrations enable row level security;
alter table public.brie_calendar_syncs enable row level security;
alter table public.brie_chat_sessions enable row level security;
alter table public.brie_chat_messages enable row level security;

-- RLS Policies for brie_profiles
create policy "Users can view their own workspace profile"
  on public.brie_profiles for select
  using (user_email = current_user_email());

create policy "Users can update their own workspace profile"
  on public.brie_profiles for update
  using (user_email = current_user_email());

create policy "Users can insert their own workspace profile"
  on public.brie_profiles for insert
  with check (user_email = current_user_email());

-- RLS Policies for brie_calendar_entries
create policy "Users can view calendar entries in their workspaces"
  on public.brie_calendar_entries for select
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can modify calendar entries in their workspaces"
  on public.brie_calendar_entries for update
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can insert calendar entries in their workspaces"
  on public.brie_calendar_entries for insert
  with check (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can delete calendar entries in their workspaces"
  on public.brie_calendar_entries for delete
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

-- RLS Policies for brie_integrations
create policy "Users can view integrations in their workspaces"
  on public.brie_integrations for select
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_integrations.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can manage integrations in their workspaces"
  on public.brie_integrations for insert, update, delete
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_integrations.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

-- RLS Policies for brie_calendar_syncs
create policy "Users can view syncs for entries in their workspaces"
  on public.brie_calendar_syncs for select
  using (
    exists (
      select 1 from public.brie_calendar_entries
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      where brie_calendar_entries.id = brie_calendar_syncs.calendar_entry_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can manage syncs for entries in their workspaces"
  on public.brie_calendar_syncs for insert, update, delete
  using (
    exists (
      select 1 from public.brie_calendar_entries
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_calendar_entries.workspace_id
      where brie_calendar_entries.id = brie_calendar_syncs.calendar_entry_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can view chat sessions in their workspaces"
  on public.brie_chat_sessions for select
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can insert chat sessions in their workspaces"
  on public.brie_chat_sessions for insert
  with check (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can update chat sessions in their workspaces"
  on public.brie_chat_sessions for update
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can delete chat sessions in their workspaces"
  on public.brie_chat_sessions for delete
  using (
    exists (
      select 1 from public.brie_profiles
      where brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can view chat messages in their workspaces"
  on public.brie_chat_messages for select
  using (
    exists (
      select 1 from public.brie_chat_sessions
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      where brie_chat_sessions.id = brie_chat_messages.session_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can insert chat messages in their workspaces"
  on public.brie_chat_messages for insert
  with check (
    exists (
      select 1 from public.brie_chat_sessions
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      where brie_chat_sessions.id = brie_chat_messages.session_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can update chat messages in their workspaces"
  on public.brie_chat_messages for update
  using (
    exists (
      select 1 from public.brie_chat_sessions
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      where brie_chat_sessions.id = brie_chat_messages.session_id
      and brie_profiles.user_email = current_user_email()
    )
  );

create policy "Users can delete chat messages in their workspaces"
  on public.brie_chat_messages for delete
  using (
    exists (
      select 1 from public.brie_chat_sessions
      join public.brie_profiles
        on brie_profiles.workspace_id = brie_chat_sessions.workspace_id
      where brie_chat_sessions.id = brie_chat_messages.session_id
      and brie_profiles.user_email = current_user_email()
    )
  );
