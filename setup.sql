-- =====================================================================
-- Chingu 1차 버전 데이터베이스 설정 (setup.sql)
-- Supabase > SQL Editor > New query 에 전체를 붙여넣고 Run 하세요.
-- 여러 번 실행해도 안전하도록 만들었습니다.
-- =====================================================================

-- ---------- 1. 테이블 ----------

create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  nickname      text not null check (char_length(nickname) between 2 and 20),
  country       text not null default '',
  native_lang   text not null,
  learning_lang text not null,
  level         text not null default 'beginner' check (level in ('beginner','intermediate','advanced')),
  interests     text[] not null default '{}',
  bio           text not null default '' check (char_length(bio) <= 200),
  avatar_color  text not null default '#A5B4FC' check (avatar_color ~ '^#[0-9A-Fa-f]{6}$'),
  birth_year    int  not null,
  pledge_at     timestamptz not null default now(),
  is_admin      boolean not null default false,
  is_banned     boolean not null default false,
  created_at    timestamptz not null default now()
);

create table if not exists public.rooms (
  id      text primary key,
  name_en text not null,
  name_ko text not null,
  sort    int  not null default 0
);

insert into public.rooms (id, name_en, name_ko, sort) values
  ('kbeauty','K-Beauty','K-뷰티',1),
  ('kfood','K-Food','K-푸드',2),
  ('kpop','K-Pop','K-팝',3),
  ('travel','Travel Korea','한국 여행',4),
  ('free','Free talk','자유 대화',5)
on conflict (id) do nothing;

create table if not exists public.room_messages (
  id            bigint generated always as identity primary key,
  room_id       text not null references public.rooms(id) on delete cascade,
  user_id       uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 1000),
  correction_of bigint references public.room_messages(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists room_messages_room_time on public.room_messages (room_id, created_at desc);

create table if not exists public.chat_requests (
  id         bigint generated always as identity primary key,
  from_id    uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  to_id      uuid not null references public.profiles(id) on delete cascade,
  note       text not null default '' check (char_length(note) <= 200),
  status     text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz not null default now(),
  unique (from_id, to_id),
  check (from_id <> to_id)
);

create table if not exists public.dm_messages (
  id            bigint generated always as identity primary key,
  request_id    bigint not null references public.chat_requests(id) on delete cascade,
  sender_id     uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body          text not null check (char_length(body) between 1 and 1000),
  correction_of bigint references public.dm_messages(id) on delete set null,
  created_at    timestamptz not null default now()
);
create index if not exists dm_messages_req_time on public.dm_messages (request_id, created_at);

create table if not exists public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);

create table if not exists public.reports (
  id           bigint generated always as identity primary key,
  reporter_id  uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  target_id    uuid not null references public.profiles(id) on delete cascade,
  context      text not null check (context in ('room','dm','profile')),
  message_id   bigint,
  message_text text not null default '' check (char_length(message_text) <= 1000),
  reason       text not null check (reason in ('dating','contact','harassment','spam','minor','other')),
  details      text not null default '' check (char_length(details) <= 500),
  status       text not null default 'open' check (status in ('open','resolved')),
  created_at   timestamptz not null default now()
);

-- ---------- 2. 도우미 함수 ----------

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false)
$$;

create or replace function public.can_post() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and not is_banned)
$$;

create or replace function public.is_blocked_between(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.blocks
                 where (blocker_id = a and blocked_id = b) or (blocker_id = b and blocked_id = a))
$$;

create or replace function public.admin_set_ban(target uuid, banned boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed';
  end if;
  update public.profiles set is_banned = banned where id = target;
end
$$;

-- ---------- 3. 보안 규칙 (RLS) ----------

alter table public.profiles      enable row level security;
alter table public.rooms         enable row level security;
alter table public.room_messages enable row level security;
alter table public.chat_requests enable row level security;
alter table public.dm_messages   enable row level security;
alter table public.blocks        enable row level security;
alter table public.reports       enable row level security;

-- 다시 실행할 때를 위해 기존 규칙 정리
do $$
declare r record;
begin
  for r in select policyname, tablename from pg_policies
           where schemaname = 'public'
             and tablename in ('profiles','rooms','room_messages','chat_requests','dm_messages','blocks','reports')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- 프로필: 로그인한 사람은 모두 볼 수 있고, 본인 것만 만들고 고칠 수 있음. 만 18세 이상(출생연도 기준)만.
create policy profiles_read on public.profiles for select to authenticated using (true);
create policy profiles_insert on public.profiles for insert to authenticated
  with check (id = auth.uid()
              and birth_year >= 1900
              and birth_year <= extract(year from now())::int - 18
              and is_admin = false and is_banned = false);
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

-- 대화방 목록
create policy rooms_read on public.rooms for select to authenticated using (true);

-- 그룹방 메시지: 누구나 읽기, 정지되지 않은 본인만 쓰기, 본인 또는 관리자만 삭제
create policy room_msg_read on public.room_messages for select to authenticated using (true);
create policy room_msg_insert on public.room_messages for insert to authenticated
  with check (user_id = auth.uid() and public.can_post());
create policy room_msg_delete on public.room_messages for delete to authenticated
  using (user_id = auth.uid() or public.is_admin());

-- 1:1 대화 요청: 당사자만 보기, 차단 관계가 아니면 요청 가능, 받은 사람만 수락/거절
create policy req_read on public.chat_requests for select to authenticated
  using (auth.uid() = from_id or auth.uid() = to_id);
create policy req_insert on public.chat_requests for insert to authenticated
  with check (from_id = auth.uid() and public.can_post()
              and not public.is_blocked_between(from_id, to_id));
create policy req_update on public.chat_requests for update to authenticated
  using (to_id = auth.uid()) with check (to_id = auth.uid());

-- 1:1 메시지: 수락된 대화의 당사자만 읽고 쓰기, 차단되면 쓰기 불가
create policy dm_read on public.dm_messages for select to authenticated
  using (exists (select 1 from public.chat_requests r
                 where r.id = request_id and r.status = 'accepted'
                   and (auth.uid() = r.from_id or auth.uid() = r.to_id)));
create policy dm_insert on public.dm_messages for insert to authenticated
  with check (sender_id = auth.uid() and public.can_post()
              and exists (select 1 from public.chat_requests r
                          where r.id = request_id and r.status = 'accepted'
                            and (auth.uid() = r.from_id or auth.uid() = r.to_id)
                            and not public.is_blocked_between(r.from_id, r.to_id)));

-- 차단: 본인 차단 목록만
create policy blocks_read on public.blocks for select to authenticated using (blocker_id = auth.uid());
create policy blocks_insert on public.blocks for insert to authenticated
  with check (blocker_id = auth.uid() and blocked_id <> auth.uid());
create policy blocks_delete on public.blocks for delete to authenticated using (blocker_id = auth.uid());

-- 신고: 누구나 신고, 본인 신고와 관리자만 보기, 관리자만 처리
create policy reports_insert on public.reports for insert to authenticated
  with check (reporter_id = auth.uid() and target_id <> auth.uid());
create policy reports_read on public.reports for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin());
create policy reports_update on public.reports for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- 4. 권한 (grant) : 처음부터 명시 ----------

grant usage on schema public to anon, authenticated;

revoke all on public.profiles, public.rooms, public.room_messages, public.chat_requests,
              public.dm_messages, public.blocks, public.reports from anon, authenticated;

-- 프로필: 출생연도는 다른 사람에게 보이지 않음. 관리자·정지 여부는 본인이 바꿀 수 없음.
grant select (id, nickname, country, native_lang, learning_lang, level, interests, bio,
              avatar_color, is_admin, is_banned, created_at) on public.profiles to authenticated;
grant insert (id, nickname, country, native_lang, learning_lang, level, interests, bio,
              avatar_color, birth_year) on public.profiles to authenticated;
grant update (nickname, country, native_lang, learning_lang, level, interests, bio,
              avatar_color) on public.profiles to authenticated;

grant select on public.rooms to authenticated;
grant select, insert, delete on public.room_messages to authenticated;
grant select, insert on public.chat_requests to authenticated;
grant update (status) on public.chat_requests to authenticated;
grant select, insert on public.dm_messages to authenticated;
grant select, insert, delete on public.blocks to authenticated;
grant select, insert on public.reports to authenticated;
grant update (status) on public.reports to authenticated;
grant usage, select on all sequences in schema public to authenticated;

revoke all on function public.is_admin(), public.can_post(), public.is_blocked_between(uuid, uuid),
                public.admin_set_ban(uuid, boolean) from public, anon;
grant execute on function public.is_admin(), public.can_post(), public.is_blocked_between(uuid, uuid),
                 public.admin_set_ban(uuid, boolean) to authenticated;

-- ---------- 5. 실시간 채팅 켜기 ----------

do $$
begin
  begin alter publication supabase_realtime add table public.room_messages; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.dm_messages;   exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.chat_requests; exception when duplicate_object then null; end;
end $$;

-- 끝. "Success. No rows returned" 가 나오면 정상입니다.
