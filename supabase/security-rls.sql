-- =====================================================================
-- Student Tools — ডাটাবেস সুরক্ষা (Row Level Security)
--
-- চালানোর আগে অবশ্যই:
--  ১. Supabase থেকে ডাটাবেসের backup নাও।
--  ২. এটা নিচের টেবিলগুলোর পুরনো সব policy মুছে নতুন করে বসায়।
--     পুরনো লাইভ সাইট আর n8n একই ডাটাবেস ব্যবহার করে — n8n-এ
--     service_role key থাকলে সমস্যা হবে না; anon key থাকলে আটকে যাবে।
--  ৩. আগে একটা test project-এ চালিয়ে দেখো।
--  ৪. Authentication > Providers > Email-এ "Confirm email" চালু রাখো।
--
-- চালাবে: Supabase Dashboard > SQL Editor > পুরোটা paste > Run
-- =====================================================================
begin;

-- অ্যাডমিন = কনফার্ম করা অ্যাডমিন ইমেইল দিয়ে লগইন করা ব্যবহারকারী
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users
    where id = auth.uid()
      and lower(email) = 'autojukti@gmail.com'
      and email_confirmed_at is not null
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- লগইন করা ব্যবহারকারীর ইমেইল
create or replace function public.my_email() returns text
language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''));
$$;

-- পুরনো policy সরানো (একটা ঢিলা policy থাকলেই সব নতুন নিয়ম বেকার)
do $$
declare p record;
begin
  for p in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in (
      'profiles','logins','user_activity','cv_submissions','content_items',
      'pending_content','site_meta','error_reports','feedback',
      'deadline_subscriptions','scholarship_alerts')
  loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

do $$
declare t text;
begin
  foreach t in array array[
    'profiles','logins','user_activity','cv_submissions','content_items',
    'pending_content','site_meta','error_reports','feedback',
    'deadline_subscriptions','scholarship_alerts']
  loop
    if to_regclass('public.' || t) is not null then
      execute format('alter table public.%I enable row level security', t);
      -- অ্যাডমিন সব পড়তে/বদলাতে পারে
      execute format(
        'create policy admin_all on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t);
    else
      raise notice 'টেবিল নেই, বাদ দেওয়া হলো: %', t;
    end if;
  end loop;
end $$;

-- সবাই পড়তে পারে, কেউ লিখতে পারে না
create policy public_read on public.content_items for select to anon, authenticated using (true);
create policy public_read on public.site_meta     for select to anon, authenticated using (true);

-- যে কেউ পাঠাতে পারে, কিন্তু পড়তে পারে না
create policy anyone_insert on public.feedback           for insert to anon, authenticated with check (true);
create policy anyone_insert on public.error_reports      for insert to anon, authenticated with check (true);
create policy anyone_insert on public.scholarship_alerts for insert to anon, authenticated with check (true);
create policy anyone_insert on public.deadline_subscriptions for insert to anon, authenticated with check (true);
create policy own_read on public.deadline_subscriptions for select to authenticated
  using (lower(email) = public.my_email());

-- নিজের তথ্য শুধু নিজে
create policy own_read   on public.profiles for select to authenticated using (id = auth.uid());
create policy own_insert on public.profiles for insert to authenticated with check (id = auth.uid());
create policy own_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy own_read   on public.logins for select to authenticated using (user_id = auth.uid());
create policy own_insert on public.logins for insert to authenticated with check (user_id = auth.uid());

create policy own_read   on public.user_activity for select to authenticated using (user_id = auth.uid());
create policy own_insert on public.user_activity for insert to authenticated with check (user_id = auth.uid());

-- CV: লগইন ছাড়াও জমা দেওয়া যায় (user_id খালি), কিন্তু অন্যের নামে নয়
create policy safe_insert on public.cv_submissions for insert to anon, authenticated
  with check (user_id is null or user_id = auth.uid());
create policy own_read on public.cv_submissions for select to authenticated using (user_id = auth.uid());

-- pending_content: শুধু অ্যাডমিন (উপরের admin_all)

commit;
