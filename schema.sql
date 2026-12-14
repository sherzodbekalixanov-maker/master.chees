create table profiles(id uuid primary key references auth.users on delete cascade, nick text unique not null check(char_length(nick) between 3 and 20), rating int not null default 100);
create table friends(a uuid not null default auth.uid() references profiles, b uuid not null references profiles, ok boolean not null default false, primary key(a,b), check(a<>b));
create unique index on friends(least(a,b),greatest(a,b));
create table messages(id bigint generated always as identity primary key, from_id uuid not null default auth.uid() references profiles, to_id uuid not null references profiles, body text not null check(char_length(body) between 1 and 500));
create table games(id bigint generated always as identity primary key, white uuid not null default auth.uid() references profiles, black uuid not null references profiles, moves text[] not null default '{}', result text, dw boolean not null default false, db boolean not null default false);

create function is_friend(x uuid) returns boolean language sql stable security definer set search_path=public as
$$select exists(select 1 from friends where ok and ((a=auth.uid() and b=x) or (b=auth.uid() and a=x)))$$;

create function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin
insert into profiles values(new.id,new.raw_user_meta_data->>'nick',case new.raw_user_meta_data->>'level' when '1' then 300 when '2' then 500 when '3' then 900 else 100 end);
return new; end$$;
create trigger on_signup after insert on auth.users for each row execute function new_user();

alter table profiles enable row level security;
alter table friends enable row level security;
alter table messages enable row level security;
alter table games enable row level security;
create policy p1 on profiles for select to authenticated using(true);
create policy f1 on friends for select to authenticated using(auth.uid() in(a,b));
create policy f2 on friends for insert to authenticated with check(a=auth.uid() and not ok);
create policy f3 on friends for update to authenticated using(b=auth.uid()) with check(b=auth.uid());
revoke update on friends from anon,authenticated; grant update(ok) on friends to authenticated;
create policy m1 on messages for select to authenticated using(auth.uid() in(from_id,to_id));
create policy m2 on messages for insert to authenticated with check(from_id=auth.uid() and is_friend(to_id));
create policy g1 on games for select to authenticated using(auth.uid() in(white,black));
create policy g2 on games for insert to authenticated with check(white=auth.uid() and is_friend(black) and moves='{}' and result is null and not dw and not db);

create function play(g bigint,san text,ply int) returns void language sql security definer set search_path=public as
$$update games set moves=array_append(moves,san) where id=g and result is null and cardinality(moves)=ply and auth.uid()=case when ply%2=0 then white else black end$$;

create function finish(g bigint,kind text) returns void language plpgsql security definer set search_path=public as $$
declare r games; me uuid:=auth.uid(); win uuid;
begin
select * into r from games where id=g for update;
if me is null or r.id is null or r.result is not null or (me<>r.white and me<>r.black) then return; end if;
if kind='loss' then
 win:=case when me=r.white then r.black else r.white end;
 update games set result=case when win=r.white then 'w' else 'b' end where id=g;
 update profiles set rating=rating+20 where id=win;
 update profiles set rating=greatest(0,rating-15) where id=me;
elsif kind='draw' then
 update games set dw=dw or me=white, db=db or me=black where id=g;
 update games set result='d' where id=g and dw and db;
end if;
end$$;
revoke execute on function play(bigint,text,int),finish(bigint,text) from public,anon;
grant execute on function play(bigint,text,int),finish(bigint,text) to authenticated;
