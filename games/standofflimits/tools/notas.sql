-- Libreta compartida de notas de STAND-OFF-LIMITS. Aplicada en el proyecto «downcastle» de Supabase. Cualquiera con el juego puede dejar y leer notas; nadie puede cambiarlas ni borrarlas.
-- Se enciende y se apaga con NUBE.activa en src/juego/notas.js.
create table public.sol_notas (
  id text primary key check (char_length(id) between 8 and 40),
  nota jsonb not null check (jsonb_typeof(nota) = 'object' and pg_column_size(nota) < 2048),
  creada timestamptz not null default now()
);
create index sol_notas_creada on public.sol_notas (creada desc);
alter table public.sol_notas enable row level security;
revoke all on public.sol_notas from anon, authenticated;
grant select, insert (id, nota) on public.sol_notas to anon, authenticated;
create policy "notas: leer" on public.sol_notas for select to anon, authenticated using (true);
create policy "notas: dejar" on public.sol_notas for insert to anon, authenticated with check (true);
-- Freno contra inundaciones: 60 notas por minuto entre todos.
create function public.sol_notas_freno() returns trigger language plpgsql security definer set search_path = '' as $$
begin if (select count(*) from public.sol_notas where creada > now() - interval '1 minute') >= 60 then raise exception 'demasiadas notas'; end if; new.creada := now(); return new; end $$;
create trigger sol_notas_freno before insert on public.sol_notas for each row execute function public.sol_notas_freno();
revoke execute on function public.sol_notas_freno() from public, anon, authenticated;
