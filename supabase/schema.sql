create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role text not null default 'member' check (role in ('member', 'super_admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.astronomy_materials (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  category text not null check (
    category in ('星象觀測', '太陽系', '深空天體', '天文攝影', '活動講義')
  ),
  file_name text not null,
  file_path text not null unique,
  file_size bigint not null default 0,
  author_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.material_comments (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.astronomy_materials(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(trim(body)) >= 2),
  created_at timestamptz not null default now()
);

create or replace function public.is_super_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'super_admin'
  );
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    new.email,
    case
      when lower(new.email) = 'klercany@gmail.com' then 'super_admin'
      else 'member'
    end
  )
  on conflict (id) do update
  set full_name = excluded.full_name,
      email = excluded.email,
      role = case
        when lower(excluded.email) = 'klercany@gmail.com' then 'super_admin'
        else public.profiles.role
      end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

insert into storage.buckets (id, name, public)
values ('materials', 'materials', true)
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.astronomy_materials enable row level security;
alter table public.material_comments enable row level security;

drop policy if exists "profiles are viewable by authenticated users" on public.profiles;
create policy "profiles are viewable by authenticated users"
on public.profiles for select
to authenticated
using (true);

drop policy if exists "users can update own profile" on public.profiles;
create policy "users can update own profile"
on public.profiles for update
to authenticated
using (auth.uid() = id)
with check (auth.uid() = id);

drop policy if exists "super admins can update any profile" on public.profiles;
create policy "super admins can update any profile"
on public.profiles for update
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "materials are viewable by authenticated users" on public.astronomy_materials;
create policy "materials are viewable by authenticated users"
on public.astronomy_materials for select
to authenticated
using (true);

drop policy if exists "users can insert own materials" on public.astronomy_materials;
create policy "users can insert own materials"
on public.astronomy_materials for insert
to authenticated
with check (auth.uid() = author_id);

drop policy if exists "users can update own materials" on public.astronomy_materials;
create policy "users can update own materials"
on public.astronomy_materials for update
to authenticated
using (auth.uid() = author_id)
with check (auth.uid() = author_id);

drop policy if exists "super admins can update all materials" on public.astronomy_materials;
create policy "super admins can update all materials"
on public.astronomy_materials for update
to authenticated
using (public.is_super_admin())
with check (public.is_super_admin());

drop policy if exists "users can delete own materials" on public.astronomy_materials;
create policy "users can delete own materials"
on public.astronomy_materials for delete
to authenticated
using (auth.uid() = author_id);

drop policy if exists "super admins can delete all materials" on public.astronomy_materials;
create policy "super admins can delete all materials"
on public.astronomy_materials for delete
to authenticated
using (public.is_super_admin());

drop policy if exists "comments are viewable by authenticated users" on public.material_comments;
create policy "comments are viewable by authenticated users"
on public.material_comments for select
to authenticated
using (true);

drop policy if exists "users can insert own comments" on public.material_comments;
create policy "users can insert own comments"
on public.material_comments for insert
to authenticated
with check (auth.uid() = author_id);

drop policy if exists "users can delete own comments" on public.material_comments;
create policy "users can delete own comments"
on public.material_comments for delete
to authenticated
using (auth.uid() = author_id);

drop policy if exists "super admins can delete all comments" on public.material_comments;
create policy "super admins can delete all comments"
on public.material_comments for delete
to authenticated
using (public.is_super_admin());

drop policy if exists "authenticated users can read materials bucket" on storage.objects;
create policy "authenticated users can read materials bucket"
on storage.objects for select
to authenticated
using (bucket_id = 'materials');

drop policy if exists "users can upload own materials files" on storage.objects;
create policy "users can upload own materials files"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'materials'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "users can update own materials files" on storage.objects;
create policy "users can update own materials files"
on storage.objects for update
to authenticated
using (
  bucket_id = 'materials'
  and (owner = auth.uid() or public.is_super_admin())
)
with check (
  bucket_id = 'materials'
  and (owner = auth.uid() or public.is_super_admin())
);

drop policy if exists "users can delete own materials files" on storage.objects;
create policy "users can delete own materials files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'materials'
  and (owner = auth.uid() or public.is_super_admin())
);
