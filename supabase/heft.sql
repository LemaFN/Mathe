-- Mathe-Heft: eine Zeile je Heftseite. Jede Person sieht nur die eigenen Zeilen.
create table public.heft_seiten (
  user_id   uuid not null references auth.users (id) on delete cascade,
  id        text not null check (char_length(id) between 1 and 64),
  position  double precision not null,
  inhalt    jsonb not null check (octet_length(inhalt::text) < 1500000),
  version   integer not null default 1,
  geaendert timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.heft_seiten enable row level security;
revoke all on public.heft_seiten from anon, authenticated;
grant select, insert, update, delete on public.heft_seiten to authenticated;

create policy "eigene Seiten lesen" on public.heft_seiten for select to authenticated
  using (user_id = (select auth.uid()));
create policy "eigene Seiten anlegen" on public.heft_seiten for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "eigene Seiten ändern" on public.heft_seiten for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "eigene Seiten löschen" on public.heft_seiten for delete to authenticated
  using (user_id = (select auth.uid()));

-- Obergrenze je Konto, damit niemand die Datenbank vollschreibt
create function public.heft_seiten_grenze() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- gelöschte Seiten bleiben als Vermerk stehen und zählen nur für die zweite Grenze
  if (select count(*) from public.heft_seiten where user_id = new.user_id and not inhalt ? 'geloescht') >= 200
     or (select count(*) from public.heft_seiten where user_id = new.user_id) >= 2000 then
    raise exception 'Höchstens 200 Seiten je Heft' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger heft_seiten_grenze before insert on public.heft_seiten
  for each row execute function public.heft_seiten_grenze();

-- Zähler gegen massenhafte Registrierungen; nur die Serverfunktion hat Zugriff
create table public.heft_registrierungen (
  id       bigint generated always as identity primary key,
  ip_hash  text not null,
  zeit     timestamptz not null default now()
);
alter table public.heft_registrierungen enable row level security;
revoke all on public.heft_registrierungen from anon, authenticated;

-- Für den GitHub-Workflow "Supabase Ping": liefert nur die Uhrzeit
create function public.heft_ping() returns timestamptz
language sql stable set search_path = '' as $$ select now() $$;
revoke all on function public.heft_ping() from public, authenticated;
grant execute on function public.heft_ping() to anon;
