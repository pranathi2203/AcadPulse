-- ============================================================================
-- Student Academic Tracker — PostgreSQL / Supabase Schema (Phase 2 Ready)
-- ============================================================================
-- Run this SQL in your Supabase SQL Editor when connecting production DB.
-- Keep demo data out of these tables; demo mode runs strictly in frontend memory.

create extension if not exists "pgcrypto";

-- 1. Student & Admin Accounts
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  role text not null default 'student' check (role in ('student', 'admin')),
  full_name text not null,
  roll_number text unique not null,
  email text unique not null,
  branch text not null default '',
  section text not null default '',
  academic_year text not null default '',
  current_semester int not null default 1 check (current_semester between 1 and 12),
  total_semesters int not null default 8 check (total_semesters between 1 and 12),
  avatar_url text default '',
  bio text default '',
  is_active boolean not null default true,
  invite_status text not null default 'active' check (invite_status in ('active', 'invited', 'deactivated')),
  gpa_mode text not null default 'hybrid' check (gpa_mode in ('automatic', 'manual', 'hybrid')),
  manual_cgpa numeric(4,2),
  -- Privacy opt-in controls for Student Comparison
  opt_in_comparison boolean not null default false,
  share_cgpa boolean not null default false,
  share_sgpa boolean not null default false,
  share_attendance boolean not null default false,
  share_semester_progress boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Subjects (Attendance + Custom Assessment Structure + Marks)
create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  semester int not null check (semester between 1 and 12),
  code text not null,
  name text not null,
  credits numeric(3,1) not null default 3,
  category text not null default 'Core',
  instructor text default '',
  attended_classes int not null default 0 check (attended_classes >= 0),
  total_classes int not null default 0 check (total_classes >= 0),
  assessments jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Semester Manual SGPA Records (kept separate from auto-calculated values)
create table if not exists public.semester_records (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  semester int not null check (semester between 1 and 12),
  term text not null default '',
  credits numeric(4,1) not null default 20,
  manual_sgpa numeric(4,2),
  unique (student_id, semester)
);

-- 4. Academic Notes
create table if not exists public.academic_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.students(id) on delete cascade,
  semester int not null default 1,
  subject_code text default '',
  title text not null,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Admin Invites Log
create table if not exists public.student_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  full_name text not null,
  roll_number text not null,
  invited_by uuid references public.students(id) on delete set null,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'revoked')),
  created_at timestamptz not null default now()
);

-- Enable Row Level Security (RLS)
alter table public.students enable row level security;
alter table public.subjects enable row level security;
alter table public.semester_records enable row level security;
alter table public.academic_notes enable row level security;
alter table public.student_invites enable row level security;

-- Basic RLS Policies (students read/update their own records; comparison only exposes opted-in rows)
create policy "Students view own or opted-in profiles"
  on public.students for select
  using (auth.uid() = auth_user_id or opt_in_comparison = true);

create policy "Students update own profile"
  on public.students for update
  using (auth.uid() = auth_user_id);

create policy "Students manage own subjects"
  on public.subjects for all
  using (exists (select 1 from public.students s where s.id = student_id and s.auth_user_id = auth.uid()));

create policy "Students manage own semester records"
  on public.semester_records for all
  using (exists (select 1 from public.students s where s.id = student_id and s.auth_user_id = auth.uid()));

create policy "Students manage own notes"
  on public.academic_notes for all
  using (exists (select 1 from public.students s where s.id = student_id and s.auth_user_id = auth.uid()));
