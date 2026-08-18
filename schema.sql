-- ============================================
-- LIBRO MAYOR - Esquema de base de datos
-- Ejecutar en Supabase: Project > SQL Editor > New query
-- ============================================

-- Tabla de perfiles (extiende auth.users con rol)
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text,
  role text default 'user' check (role in ('user','admin')),
  created_at timestamp with time zone default now()
);

-- Crear perfil automáticamente cuando alguien se registra
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email);
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Ingresos
create table if not exists incomes (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  description text not null,
  amount numeric not null,
  currency text not null default 'BOB',
  type text not null default 'variable',
  date date default current_date,
  created_at timestamp with time zone default now()
);

-- Gastos
create table if not exists expenses (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  description text not null,
  amount numeric not null,
  currency text not null default 'BOB',
  category text not null default 'Otros',
  type text not null default 'variable',
  date date default current_date,
  created_at timestamp with time zone default now()
);

-- Metas de ahorro
create table if not exists goals (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references auth.users on delete cascade not null,
  name text not null,
  target numeric default 0,
  current numeric default 0,
  created_at timestamp with time zone default now()
);

-- Tipo de cambio personal
create table if not exists settings (
  user_id uuid references auth.users on delete cascade primary key,
  exchange_rate numeric default 6.96
);

-- ============================================
-- Seguridad a nivel de fila (RLS)
-- Cada usuario ve/edita solo lo suyo. El admin ve todo (solo lectura de otros).
-- ============================================
alter table profiles enable row level security;
alter table incomes enable row level security;
alter table expenses enable row level security;
alter table goals enable row level security;
alter table settings enable row level security;

-- Función auxiliar: ¿el usuario actual es admin?
create or replace function public.is_admin()
returns boolean as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$ language sql security definer stable;

-- Profiles: cada quien ve su propio perfil; admin ve todos
create policy "profiles_select" on profiles for select
  using (auth.uid() = id or public.is_admin());
create policy "profiles_update_own" on profiles for update
  using (auth.uid() = id);

-- Incomes
create policy "incomes_select" on incomes for select
  using (auth.uid() = user_id or public.is_admin());
create policy "incomes_insert" on incomes for insert
  with check (auth.uid() = user_id);
create policy "incomes_update" on incomes for update
  using (auth.uid() = user_id);
create policy "incomes_delete" on incomes for delete
  using (auth.uid() = user_id);

-- Expenses
create policy "expenses_select" on expenses for select
  using (auth.uid() = user_id or public.is_admin());
create policy "expenses_insert" on expenses for insert
  with check (auth.uid() = user_id);
create policy "expenses_update" on expenses for update
  using (auth.uid() = user_id);
create policy "expenses_delete" on expenses for delete
  using (auth.uid() = user_id);

-- Goals
create policy "goals_select" on goals for select
  using (auth.uid() = user_id or public.is_admin());
create policy "goals_insert" on goals for insert
  with check (auth.uid() = user_id);
create policy "goals_update" on goals for update
  using (auth.uid() = user_id);
create policy "goals_delete" on goals for delete
  using (auth.uid() = user_id);

-- Settings
create policy "settings_select" on settings for select
  using (auth.uid() = user_id or public.is_admin());
create policy "settings_upsert" on settings for insert
  with check (auth.uid() = user_id);
create policy "settings_update" on settings for update
  using (auth.uid() = user_id);

-- ============================================
-- ÚLTIMO PASO (hacelo manualmente después de registrarte en la app):
-- Convertite en admin reemplazando tu correo:
--
-- update profiles set role = 'admin' where email = 'tu_correo@ejemplo.com';
-- ============================================
