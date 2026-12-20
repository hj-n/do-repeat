-- Do Repeat 서버 (Supabase). 계정마다 프로필 하나, 반복·인증·사진은 계정에 묶여요.
-- 모든 표에 행 보안(RLS)을 켜요: 앱에 들어 있는 공개 키로는 규칙이 허락한 것만 읽고 쓸 수 있어요.

-- 프로필: 로그인 계정(auth.users)과 같은 id. @아이디는 모두에게 하나뿐 (영문 소문자, 숫자, . _ 3~20자)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  display_name text not null default '' check (char_length(display_name) <= 30),
  bio text check (char_length(bio) <= 80),
  avatar_url text,
  is_private boolean not null default false,
  check_in_visibility text not null default 'public' check (check_in_visibility in ('public', 'private')),
  milestone_visibility text not null default 'public' check (milestone_visibility in ('public', 'private')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 팔로우: 비공개 계정이면 요청(pending), 아니면 바로 팔로우(accepted)
create table public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  followee_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'accepted' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (follower_id, followee_id),
  check (follower_id <> followee_id)
);
create index follows_followee on public.follows (followee_id);

-- 이 계정의 게시물을 볼 수 있나 (나, 공개 계정, 또는 승인된 팔로워)
create function public.can_see_account(owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select owner = auth.uid()
    or exists (select 1 from profiles p where p.id = owner and not p.is_private)
    or exists (select 1 from follows f where f.follower_id = auth.uid() and f.followee_id = owner and f.status = 'accepted');
$$;

-- 반복: 앱의 반복(Habit)에서 장소를 뺀 나머지를 data에 그대로 (이름, 분류, 인증 방법, 질문, 대표 사진 …)
create table public.habits (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null,
  data jsonb not null,
  created_at timestamptz not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 장소 (좌표, 주소): 나만 봐요
create table public.habit_places (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  habit_id text not null,
  place jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, habit_id),
  foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade
);

-- 인증: 앱의 CheckIn을 data에 그대로 (사진은 photos 저장소 주소)
create table public.check_ins (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null,
  habit_id text not null,
  day text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id),
  foreign key (user_id, habit_id) references public.habits (user_id, id) on delete cascade
);
create index check_ins_habit on public.check_ins (user_id, habit_id, day);

-- 게시물은 (주인, 게시물 id)로 찾아요. 게시물 id는 앱 규칙: 인증 c-<인증 id>, 달성 m-<인증 id>
create table public.likes (
  post_owner uuid not null references public.profiles (id) on delete cascade,
  post_id text not null,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_owner, post_id, user_id)
);

create table public.comments (
  id uuid primary key default gen_random_uuid(),
  post_owner uuid not null references public.profiles (id) on delete cascade,
  post_id text not null,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  parent_id uuid references public.comments (id) on delete cascade,
  text text not null check (char_length(text) between 1 and 200),
  created_at timestamptz not null default now()
);
create index comments_post on public.comments (post_owner, post_id);

create table public.comment_likes (
  comment_id uuid not null references public.comments (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (comment_id, user_id)
);

-- 행 보안
alter table public.profiles enable row level security;
alter table public.follows enable row level security;
alter table public.habits enable row level security;
alter table public.habit_places enable row level security;
alter table public.check_ins enable row level security;
alter table public.likes enable row level security;
alter table public.comments enable row level security;
alter table public.comment_likes enable row level security;

-- 프로필: 로그인한 사람은 누구나 읽고 (사람 찾기), 내 것만 만들고 고쳐요
create policy "profiles read" on public.profiles for select to authenticated using (true);
create policy "profiles insert own" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles delete own" on public.profiles for delete to authenticated using (id = auth.uid());

-- 팔로우: 승인된 관계는 누구나(팔로워 수), 요청은 당사자만. 팔로우는 내가 걸고, 승인은 상대가, 끊기는 둘 다
create policy "follows read" on public.follows for select to authenticated
  using (status = 'accepted' or follower_id = auth.uid() or followee_id = auth.uid());
create policy "follows insert own" on public.follows for insert to authenticated with check (follower_id = auth.uid());
create policy "follows accept" on public.follows for update to authenticated
  using (followee_id = auth.uid()) with check (followee_id = auth.uid() and status = 'accepted');
create policy "follows delete" on public.follows for delete to authenticated
  using (follower_id = auth.uid() or followee_id = auth.uid());

-- 팔로우 걸 때 상태는 서버가 정해요 (비공개 계정이면 요청)
create function public.follow_status() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.status := case when (select is_private from profiles where id = new.followee_id) then 'pending' else 'accepted' end;
  return new;
end;
$$;
create trigger follows_status before insert on public.follows for each row execute function public.follow_status();

-- 공개로 바꾸면 대기 중인 요청은 모두 수락
create function public.accept_pending_when_public() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if old.is_private and not new.is_private then
    update follows set status = 'accepted' where followee_id = new.id and status = 'pending';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
create trigger profiles_public before update on public.profiles for each row execute function public.accept_pending_when_public();

-- 반복·인증: 내 것은 모두, 남의 것은 볼 수 있는 계정이면 읽기만 (인증은 인증 게시물이 공개일 때)
create policy "habits own" on public.habits for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "habits read" on public.habits for select to authenticated using (public.can_see_account(user_id));
create policy "places own" on public.habit_places for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "check_ins own" on public.check_ins for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "check_ins read" on public.check_ins for select to authenticated
  using (public.can_see_account(user_id)
    and exists (select 1 from public.profiles p where p.id = check_ins.user_id and p.check_in_visibility = 'public'));

-- 좋아요·댓글: 볼 수 있는 게시물에만, 지우기는 내 것 (댓글은 게시물 주인도)
create policy "likes read" on public.likes for select to authenticated using (public.can_see_account(post_owner));
create policy "likes insert own" on public.likes for insert to authenticated
  with check (user_id = auth.uid() and public.can_see_account(post_owner));
create policy "likes delete own" on public.likes for delete to authenticated using (user_id = auth.uid());
create policy "comments read" on public.comments for select to authenticated using (public.can_see_account(post_owner));
create policy "comments insert own" on public.comments for insert to authenticated
  with check (author_id = auth.uid() and public.can_see_account(post_owner));
create policy "comments delete" on public.comments for delete to authenticated
  using (author_id = auth.uid() or post_owner = auth.uid());
create policy "comment likes read" on public.comment_likes for select to authenticated using (true);
create policy "comment likes insert own" on public.comment_likes for insert to authenticated with check (user_id = auth.uid());
create policy "comment likes delete own" on public.comment_likes for delete to authenticated using (user_id = auth.uid());

grant select, insert, update, delete on all tables in schema public to authenticated;
revoke all on all tables in schema public from anon;

-- 사진 저장소: 누구나 주소로 볼 수 있고(피드), 올리기·지우기는 내 폴더(<내 id>/…)에만
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']);
create policy "photos insert own" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos update own" on storage.objects for update to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "photos delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text);
