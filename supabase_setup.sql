-- P5 English Hub: one table, locked so each signed-in user can only touch their own rows.
-- Use ONLY in the NEW P5 Supabase project (not the P6 one).
-- Run this ONCE in Supabase: SQL Editor > New query > paste all > Run.

create table if not exists public.progress (
  user_id    uuid        not null default auth.uid() references auth.users(id) on delete cascade,
  app_key    text        not null,
  data       text        not null,
  rev        bigint      not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, app_key),
  -- only the 9 known apps may be stored, and no row may be huge
  constraint app_key_allowed check (app_key in (
    'p5_vocab_mcq_v1','p5vcloze_v1','p5_grammar_mcq_v1','p5_grammar_cloze_v1','p5_editing_v1',
    'p5cc_v1','oe_p5_adam_v1','p5_synthesis_transformation_v1','vt_p5_visual_v1')),
  constraint data_size check (length(data) < 1500000)
);

-- every update raises the revision number (the hub uses this to avoid overwriting newer progress)
create or replace function public.progress_bump() returns trigger language plpgsql as $$
begin
  new.rev := old.rev + 1;
  new.updated_at := now();
  new.user_id := old.user_id;
  new.app_key := old.app_key;
  return new;
end $$;

drop trigger if exists progress_bump_trg on public.progress;
create trigger progress_bump_trg before update on public.progress
  for each row execute function public.progress_bump();

-- lock the table: only a signed-in user, only their own rows
alter table public.progress enable row level security;

drop policy if exists "own rows read"   on public.progress;
drop policy if exists "own rows insert" on public.progress;
drop policy if exists "own rows update" on public.progress;
drop policy if exists "own rows delete" on public.progress;

create policy "own rows read"   on public.progress for select to authenticated using (auth.uid() = user_id);
create policy "own rows insert" on public.progress for insert to authenticated with check (auth.uid() = user_id);
create policy "own rows update" on public.progress for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own rows delete" on public.progress for delete to authenticated using (auth.uid() = user_id);

revoke all on public.progress from anon;
grant select, insert, update, delete on public.progress to authenticated;
