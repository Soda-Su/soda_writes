create table workspaces (
  id text primary key,
  name text not null,
  description text not null,
  content_north_star text not null,
  created_at timestamptz not null default now()
);

create table members (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  name text not null,
  email text not null,
  title text not null,
  accent text not null
);

create table style_cases (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  title text not null,
  type text not null,
  platform text not null,
  content text not null,
  notes text not null,
  tags jsonb not null default '[]'::jsonb,
  audience text not null,
  opening_pattern text not null,
  closing_pattern text not null,
  highlight_snippet text not null,
  visual_keywords jsonb not null default '[]'::jsonb,
  source_name text,
  asset_file_name text,
  created_by_member_id text not null references members(id),
  created_at timestamptz not null default now()
);

create table style_profiles (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  name text not null,
  creator_label text not null,
  tone_summary text not null,
  structure_summary text not null,
  layout_summary text not null,
  visual_summary text not null,
  reusable_rules jsonb not null default '[]'::jsonb,
  tone_keywords jsonb not null default '[]'::jsonb,
  opening_patterns jsonb not null default '[]'::jsonb,
  closing_patterns jsonb not null default '[]'::jsonb,
  visual_keywords jsonb not null default '[]'::jsonb,
  signature_snippets jsonb not null default '[]'::jsonb,
  stats jsonb not null default '{}'::jsonb,
  representative_case_ids jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table source_packs (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  title text not null,
  topic text not null,
  source_type text not null,
  url text,
  raw_text text not null,
  notes text not null,
  extracted_facts jsonb not null default '[]'::jsonb,
  status text not null,
  source_name text,
  created_by_member_id text not null references members(id),
  created_at timestamptz not null default now()
);

create table generation_requests (
  id text primary key,
  workspace_id text not null references workspaces(id) on delete cascade,
  style_profile_id text not null references style_profiles(id),
  source_pack_ids jsonb not null default '[]'::jsonb,
  topic text not null,
  audience text not null,
  output_target text not null,
  status text not null,
  constraints jsonb not null default '[]'::jsonb,
  created_by_member_id text not null references members(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table generated_articles (
  id text primary key,
  request_id text not null references generation_requests(id) on delete cascade,
  title text not null,
  summary text not null,
  markdown text not null,
  title_candidates jsonb not null default '[]'::jsonb,
  hero_image_suggestions jsonb not null default '[]'::jsonb,
  version integer not null,
  created_at timestamptz not null default now()
);

create table generated_image_assets (
  id text primary key,
  request_id text not null references generation_requests(id) on delete cascade,
  role text not null,
  headline text not null,
  caption text not null,
  visual_prompt text not null,
  palette jsonb not null default '[]'::jsonb,
  aspect_ratio text not null,
  created_at timestamptz not null default now()
);

create table generated_xhs_posts (
  id text primary key,
  request_id text not null references generation_requests(id) on delete cascade,
  title text not null,
  caption text not null,
  slide_ids jsonb not null default '[]'::jsonb,
  publishing_notes jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

create table feedback_records (
  id text primary key,
  request_id text not null references generation_requests(id) on delete cascade,
  target_id text not null,
  content_type text not null,
  verdict text not null,
  comment text not null,
  created_by_member_id text not null references members(id),
  created_at timestamptz not null default now()
);
