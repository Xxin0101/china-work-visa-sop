-- Run in Supabase SQL Editor as project administrator. Contains no personal data.
begin;
create table if not exists public.visa_cases(id uuid primary key, title text not null);
create table if not exists public.visa_members(case_id uuid references public.visa_cases(id) on delete cascade, user_id uuid references auth.users(id) on delete cascade, role text not null check(role in ('editor','viewer','admin')), primary key(case_id,user_id));
create table if not exists public.visa_documents(case_id uuid primary key references public.visa_cases(id) on delete cascade, html text not null);
create table if not exists public.visa_nodes(case_id uuid references public.visa_cases(id) on delete cascade, id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), primary key(case_id,id));
create table if not exists public.visa_tasks(case_id uuid not null, id text not null, node_id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), primary key(case_id,id), foreign key(case_id,node_id) references public.visa_nodes(case_id,id));
create table if not exists public.visa_fields(case_id uuid references public.visa_cases(id) on delete cascade, id text not null, data jsonb not null default '{}', updated_at timestamptz not null default now(), primary key(case_id,id));
create table if not exists public.visa_audit(id bigint generated always as identity primary key, case_id uuid references public.visa_cases(id), actor_id uuid, actor_label text not null, changed_at timestamptz not null default now(), entity text not null, entity_id text not null, field text not null, old_value jsonb, new_value jsonb);
create index if not exists visa_audit_case_time on public.visa_audit(case_id,id desc);
create index if not exists visa_members_user on public.visa_members(user_id,case_id);
create or replace function public.visa_is_member(cid uuid, editing boolean default false) returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from public.visa_members where case_id=cid and user_id=(select auth.uid()) and (not editing or role in ('admin','editor')))
$$;
revoke all on function public.visa_is_member(uuid,boolean) from public,anon;
grant execute on function public.visa_is_member(uuid,boolean) to authenticated;
alter table public.visa_cases enable row level security;
alter table public.visa_members enable row level security;
alter table public.visa_documents enable row level security;
alter table public.visa_nodes enable row level security;
alter table public.visa_tasks enable row level security;
alter table public.visa_fields enable row level security;
alter table public.visa_audit enable row level security;
drop policy if exists read_member on public.visa_cases;
create policy read_member on public.visa_cases for select to authenticated using(public.visa_is_member(id));
drop policy if exists read_self on public.visa_members;
create policy read_self on public.visa_members for select to authenticated using(user_id=(select auth.uid()));
do $$ declare tbl text; begin
foreach tbl in array array['visa_documents','visa_nodes','visa_tasks','visa_fields','visa_audit'] loop
 execute format('drop policy if exists read_member on public.%I',tbl);
 execute format('create policy read_member on public.%I for select to authenticated using (public.visa_is_member(case_id))',tbl);
end loop;end $$;
revoke all on public.visa_cases,public.visa_members,public.visa_documents,public.visa_nodes,public.visa_tasks,public.visa_fields,public.visa_audit from anon,authenticated;
grant select on public.visa_cases,public.visa_members,public.visa_documents,public.visa_nodes,public.visa_tasks,public.visa_fields,public.visa_audit to authenticated;

create or replace function public.visa_record_change() returns trigger language plpgsql security definer set search_path='' as $$
declare k text; olddata jsonb; begin
olddata:=case when TG_OP='INSERT' then '{}'::jsonb else old.data end;
new.updated_at:=now();
for k in select jsonb_object_keys(new.data || olddata) loop
 if (new.data->k) is distinct from (olddata->k) then
 insert into public.visa_audit(case_id,actor_id,actor_label,entity,entity_id,field,old_value,new_value)
 values(new.case_id,auth.uid(),coalesce(auth.jwt()->>'email','administrator import'),TG_TABLE_NAME,new.id,k,olddata->k,new.data->k);
 end if;
end loop;
return new;end $$;
revoke all on function public.visa_record_change() from public,anon,authenticated;
do $$ declare tbl text;begin
foreach tbl in array array['visa_nodes','visa_tasks','visa_fields'] loop
 execute format('drop trigger if exists record_change on public.%I',tbl);
 execute format('create trigger record_change before insert or update on public.%I for each row execute function public.visa_record_change()',tbl);
end loop;end $$;

create or replace function public.visa_write_field(p_case uuid,p_kind text,p_id text,p_field text,p_value jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; tbl text;begin
if not public.visa_is_member(p_case,true) then raise exception 'Not authorized' using errcode='42501';end if;
if p_value is null or length(p_value::text)>12000 then raise exception 'Invalid value';end if;
if p_kind='node' then
 tbl:='visa_nodes';
 if p_field not in ('status','owner','due','done','application','note','title','description') then raise exception 'Invalid field';end if;
 if jsonb_typeof(p_value)<>'string' then raise exception 'String required';end if;
 if p_field='status' and (p_value#>>'{}') not in ('未开始','进行中','已提交待受理','已正式受理','待补正/受阻','已完成','不适用（已确认）') then raise exception 'Invalid status';end if;
elsif p_kind='task' then
 tbl:='visa_tasks';
 if p_field='checked' then if jsonb_typeof(p_value)<>'boolean' then raise exception 'Boolean required';end if;
 elsif p_field='text' then if jsonb_typeof(p_value)<>'string' then raise exception 'String required';end if;
 else raise exception 'Invalid field';end if;
elsif p_kind='case' then
 tbl:='visa_fields';
 if p_field<>'value' or p_id not in ('wp','rp','leave','entry','staydate','today','cancel','accept','exit') or jsonb_typeof(p_value)<>'string' then raise exception 'Invalid date field';end if;
else raise exception 'Invalid entity';end if;
if (p_kind='case' or (p_kind='node' and p_field in ('due','done'))) and p_value#>>'{}'<>'' then
 if (p_value#>>'{}') !~ '^\d{4}-\d{2}-\d{2}$' or to_char((p_value#>>'{}')::date,'YYYY-MM-DD')<>p_value#>>'{}' then raise exception 'Invalid date';end if;
end if;
-- UPDATE locks the individual row; jsonb_set changes only this field.
execute format('update public.%I set data=jsonb_set(data,array[$1],$2,true) where case_id=$3 and id=$4 returning data',tbl) into result using p_field,p_value,p_case,p_id;
if result is null then raise exception 'Record not found';end if;
return result;
end $$;
revoke all on function public.visa_write_field(uuid,text,text,text,jsonb) from public,anon;
grant execute on function public.visa_write_field(uuid,text,text,text,jsonb) to authenticated;
-- Publish field updates; RLS limits delivered records to authorized members.
do $$ declare tbl text;begin
foreach tbl in array array['visa_nodes','visa_tasks','visa_fields'] loop
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename=tbl) then execute format('alter publication supabase_realtime add table public.%I',tbl);end if;
end loop;end $$;
notify pgrst,'reload schema';
commit;
