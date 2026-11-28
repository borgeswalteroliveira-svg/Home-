-- WERK HOME — schema inicial. Executar SOMENTE em um projeto Supabase dedicado à família.
-- Não contém dados pessoais, e-mails, senhas, saldos ou credenciais.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public,anon;
grant usage on schema private to authenticated;

create table public.families(
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Família' check(length(btrim(name)) between 2 and 80),
  created_at timestamptz not null default now()
);
create table public.family_members(
  user_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references public.families(id) on delete restrict,
  display_name text not null check(length(btrim(display_name)) between 2 and 80),
  role text not null check(role in ('owner','member')),
  active boolean not null default true,
  joined_at timestamptz not null default now(),
  unique(family_id,user_id)
);
-- Adicionar membros somente via administração do Supabase (sem cadastro aberto).
create function private.limit_family_members() returns trigger
language plpgsql set search_path='' as $$
begin
  if (select count(*) from public.family_members where family_id=new.family_id)>=2 then
    raise exception 'A família permite no máximo dois acessos.';
  end if;
  return new;
end $$;
create trigger family_members_limit before insert on public.family_members
for each row execute function private.limit_family_members();
revoke all on function private.limit_family_members() from public,anon,authenticated;

-- Restrição segura centralizada, fora do schema exposto à API.
create function private.my_family_id() returns uuid
language sql stable security definer set search_path='' as $$
 select m.family_id from public.family_members m
 where m.user_id=(select auth.uid()) and m.active=true limit 1;
$$;
revoke all on function private.my_family_id() from public,anon;
grant execute on function private.my_family_id() to authenticated;

create table public.transactions(
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete restrict,
  kind text not null check(kind in ('income','expense')),
  title text not null check(length(btrim(title)) between 2 and 120),
  category text not null check(length(btrim(category)) between 2 and 60),
  amount_cents bigint not null check(amount_cents between 1 and 999999999999),
  occurred_on date not null,
  due_on date,
  is_settled boolean not null default true,
  paid_by uuid,
  notes text check(notes is null or length(notes)<=800),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(family_id,paid_by) references public.family_members(family_id,user_id),
  foreign key(family_id,created_by) references public.family_members(family_id,user_id),
  check(not is_settled or paid_by is not null)
);
create index transactions_family_date_idx on public.transactions(family_id,occurred_on desc);
create index transactions_family_due_idx on public.transactions(family_id,due_on) where is_settled=false;

create table public.monthly_budgets(
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete restrict,
  month date not null check(extract(day from month)=1),
  category text not null check(length(btrim(category)) between 2 and 60),
  limit_cents bigint not null check(limit_cents between 0 and 999999999999),
  created_by uuid not null default auth.uid(),
  updated_at timestamptz not null default now(),
  unique(family_id,month,category),
  foreign key(family_id,created_by) references public.family_members(family_id,user_id)
);
create table public.family_goals(
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete restrict,
  title text not null check(length(btrim(title)) between 2 and 120),
  target_cents bigint not null check(target_cents>0),
  saved_cents bigint not null default 0 check(saved_cents>=0),
  due_on date,
  notes text check(notes is null or length(notes)<=800),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(family_id,created_by) references public.family_members(family_id,user_id)
);
create table public.family_tasks(
  id uuid primary key default gen_random_uuid(),
  family_id uuid not null references public.families(id) on delete restrict,
  title text not null check(length(btrim(title)) between 2 and 160),
  category text not null default 'Família' check(length(btrim(category)) between 2 and 60),
  due_on date,
  assigned_to uuid,
  done boolean not null default false,
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key(family_id,assigned_to) references public.family_members(family_id,user_id),
  foreign key(family_id,created_by) references public.family_members(family_id,user_id)
);
create index tasks_family_due_idx on public.family_tasks(family_id,done,due_on);

create function private.touch_family_row() returns trigger language plpgsql set search_path='' as $$
begin
  new.updated_at=now();
  return new;
end $$;
revoke all on function private.touch_family_row() from public,anon,authenticated;
create trigger transactions_touch before update on public.transactions for each row execute function private.touch_family_row();
create trigger budgets_touch before update on public.monthly_budgets for each row execute function private.touch_family_row();
create trigger goals_touch before update on public.family_goals for each row execute function private.touch_family_row();
create trigger tasks_touch before update on public.family_tasks for each row execute function private.touch_family_row();

-- Garante que autoria e família não possam ser adulteradas por um usuário conectado.
create function private.protect_family_identity() returns trigger
language plpgsql set search_path='' as $$
begin
 if new.family_id is distinct from old.family_id or new.created_by is distinct from old.created_by then
   raise exception 'Família e autoria não podem ser alteradas.' using errcode='42501';
 end if;
 return new;
end $$;
revoke all on function private.protect_family_identity() from public,anon,authenticated;
create trigger transactions_identity before update on public.transactions for each row execute function private.protect_family_identity();
create trigger budgets_identity before update on public.monthly_budgets for each row execute function private.protect_family_identity();
create trigger goals_identity before update on public.family_goals for each row execute function private.protect_family_identity();
create trigger tasks_identity before update on public.family_tasks for each row execute function private.protect_family_identity();

alter table public.families enable row level security;
alter table public.family_members enable row level security;
alter table public.transactions enable row level security;
alter table public.monthly_budgets enable row level security;
alter table public.family_goals enable row level security;
alter table public.family_tasks enable row level security;
revoke all on public.families,public.family_members,public.transactions,public.monthly_budgets,public.family_goals,public.family_tasks from public,anon,authenticated;
grant select on public.families,public.family_members to authenticated;
grant select,insert,update,delete on public.transactions,public.monthly_budgets,public.family_goals,public.family_tasks to authenticated;

create policy family_read on public.families for select to authenticated
 using (id=(select private.my_family_id()));
create policy family_members_read on public.family_members for select to authenticated
 using (family_id=(select private.my_family_id()));

create policy transactions_read on public.transactions for select to authenticated
 using (family_id=(select private.my_family_id()));
create policy transactions_insert on public.transactions for insert to authenticated
 with check(family_id=(select private.my_family_id()) and created_by=(select auth.uid()));
create policy transactions_update on public.transactions for update to authenticated
 using (family_id=(select private.my_family_id()))
 with check(family_id=(select private.my_family_id()));
create policy transactions_delete on public.transactions for delete to authenticated
 using (family_id=(select private.my_family_id()));

create policy budgets_read on public.monthly_budgets for select to authenticated
 using (family_id=(select private.my_family_id()));
create policy budgets_insert on public.monthly_budgets for insert to authenticated
 with check(family_id=(select private.my_family_id()) and created_by=(select auth.uid()));
create policy budgets_update on public.monthly_budgets for update to authenticated
 using (family_id=(select private.my_family_id()))
 with check(family_id=(select private.my_family_id()));

create policy goals_read on public.family_goals for select to authenticated
 using (family_id=(select private.my_family_id()));
create policy goals_insert on public.family_goals for insert to authenticated
 with check(family_id=(select private.my_family_id()) and created_by=(select auth.uid()));
create policy goals_update on public.family_goals for update to authenticated
 using (family_id=(select private.my_family_id()))
 with check(family_id=(select private.my_family_id()));

create policy tasks_read on public.family_tasks for select to authenticated
 using (family_id=(select private.my_family_id()));
create policy tasks_insert on public.family_tasks for insert to authenticated
 with check(family_id=(select private.my_family_id()) and created_by=(select auth.uid()));
create policy tasks_update on public.family_tasks for update to authenticated
 using (family_id=(select private.my_family_id()))
 with check(family_id=(select private.my_family_id()));
create policy tasks_delete on public.family_tasks for delete to authenticated
 using (family_id=(select private.my_family_id()));

-- Após criar o projeto, criar a família e convidar exatamente duas pessoas no Auth Dashboard.
-- Recomendado desativar cadastros públicos nas configurações Auth do Supabase.
-- Exemplo ADMINISTRATIVO, não executar com emails fictícios:
-- insert into public.families(name) values('Nossa família') returning id;
-- [Depois de criar/convidar os dois usuários em Auth > Users:]
-- insert into public.family_members(user_id,family_id,display_name,role)
-- select id,'<UUID FAMÍLIA>'::uuid,'Pessoa 1','owner' from auth.users where email='<EMAIL REAL DO WALTER>';
-- insert into public.family_members(user_id,family_id,display_name,role)
-- select id,'<UUID FAMÍLIA>'::uuid,'Pessoa 2','member' from auth.users where email='<EMAIL REAL DA NAYANE>';
