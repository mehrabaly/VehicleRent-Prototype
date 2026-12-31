create schema vr;
set search_path=vr,public;
create domain label as text check(length(trim(value)) between 1 and 240);
create domain cash_rs as int check(value between 0 and 100000000);
create table profiles(id uuid primary key references auth.users,email label unique not null,access text not null default 'Customer' check(access in ('Customer','Staff','Owner')),active boolean not null default true);
create table customers(id serial primary key,account uuid unique references profiles,name label not null,phone text unique not null check(phone ~ '^03[0-9]{9}$'),cnic text unique not null check(cnic ~ '^[0-9]{13}$'),licence label unique not null);
create table vehicles(id serial primary key,plate text unique not null check(plate ~ '^[A-Z]{2,4}-[0-9]{1,4}$'),make label not null,model label not null,kind text not null check(kind in ('Hatchback','Sedan','SUV','Convertible','Van','Pickup')),gear label not null,seats int not null check(seats between 1 and 30),rate cash_rs not null,deposit cash_rs not null,km cash_rs not null,enabled boolean not null default true,created date default current_date);
create table bookings(id serial primary key,cid int not null references customers,vid int not null references vehicles,a timestamp not null,z timestamp not null,rate cash_rs not null,deposit cash_rs not null,state text not null default 'Pending' check(state in ('Pending','Confirmed','Active','Returned','Cancelled')),fee bigint generated always as (ceil(extract(epoch from z-a)/86400)::bigint*rate) stored,check(z>a and z-a<=interval '365 days'));
create index periods on bookings(vid,a,z);
create index customer_bookings on bookings(cid);
create table agreements(id int primary key references bookings,terms label not null,issued timestamp default localtimestamp,departure timestamp,kmout cash_rs,fuelout int check(fuelout between 0 and 100),notesout label,arrival timestamp,kmin cash_rs,fuelin int check(fuelin between 0 and 100),notesin label,extra cash_rs not null default 0,reason text,check(extra=0 or length(trim(coalesce(reason,''))) between 1 and 240),check(kmin>=kmout and arrival>=departure));
create table payments(id serial primary key,bid int not null references bookings,amount cash_rs not null check(amount>0),kind text not null check(kind in ('Rent','Deposit','Refund')),method label not null,reference text,day date not null check(day<=current_date),token uuid not null unique);
create index receipts on payments(bid);
create table maintenance(id serial primary key,vid int not null references vehicles,kind label not null,provider label not null,notes label not null,a timestamp not null,z timestamp not null check(z>a),cost cash_rs not null,state text default 'Scheduled',finished timestamp,details label);
create index workshop on maintenance(vid,state);
create table expenses(id serial primary key,vid int references vehicles,service int unique references maintenance,kind label not null,notes label not null,amount cash_rs not null check(amount>0),day date not null check(day<=current_date),token uuid unique not null);
create table history(id serial primary key,actor uuid references profiles,action text,record text,at timestamp default localtimestamp,changes jsonb);
do $$ declare t text; begin
 foreach t in array array['profiles','customers','vehicles','bookings','agreements','payments','maintenance','expenses','history'] loop
 execute format('alter table vr.%I enable row level security',t);
 end loop;
end $$;
revoke all on schema vr from public,anon,authenticated;
create view ledger as select b.*,coalesce(g.extra,0)+fee total,coalesce(p.paid,0) paid,coalesce(p.held,0) held,fee+coalesce(g.extra,0)-coalesce(p.paid,0) balance from bookings b left join agreements g using(id)
left join lateral (select sum(amount) filter(where kind='Rent') paid,sum(case kind when 'Deposit' then amount when 'Refund' then -amount else 0 end) held from payments where bid=b.id) p on true;

create function vr.blocked(v int,l timestamp,h timestamp,skip_id int default 0,skip_service int default 0) returns boolean language sql as $$
select exists(select from vr.bookings where vid=v and id<>skip_id and state in ('Active','Confirmed') and a<h and (z>l or state='Active' and z<localtimestamp))
 or exists(select from vr.maintenance where vid=v and id<>skip_service and (state='In progress' or state='Scheduled' and a<h and z>l))
$$;
create function public.rental(op text,p jsonb default '{}') returns jsonb language plpgsql security definer set search_path=pg_catalog,vr set timezone='Asia/Karachi' as $$
declare
 u uuid:=auth.uid(); me profiles; office boolean:=false; boss boolean:=false;
 k int:=(p->>'id')::int; v int:=(p->>'vid')::int; c int:=(p->>'cid')::int;
 l timestamp:=(p->>'a')::timestamp; h timestamp:=(p->>'z')::timestamp;
 b ledger; car vehicles; m maintenance; n int:=(p->>'amount')::int; odo int:=(p->>'km')::int;
 fuel int:=(p->>'fuel')::int; target uuid; result jsonb; oldrow jsonb;
begin
 if u is not null then
 select * into me from profiles where id=u;
 if not found then
 insert into profiles(id,email) select id,email from auth.users where id=u and email_confirmed_at is not null returning * into me;
 end if;
 if me.active is not true then raise exception 'Verify your email or contact the owner about access.';end if;
 office:=me.access in ('Staff','Owner');boss:=me.access='Owner';
 end if;
 if op='read' then
 if l is null or h is null or l>=h or h-l>interval '365 days' then raise exception 'Choose a return after pickup, within one year.';end if;
 select jsonb_build_object('me',me,
 'cars',(select jsonb_agg((case when office then to_jsonb(t) else to_jsonb(t)-'km'-'plate' end)||jsonb_build_object('free',enabled and not blocked(id,l,h)) order by id) from vehicles t where office or enabled and not blocked(id,l,h) or exists(select from bookings join customers on customers.id=cid where account=u and vid=t.id)),
 'people',(select jsonb_agg(t order by id) from customers t where office or account=u),
 'trips',(select jsonb_agg(to_jsonb(t)||jsonb_build_object('contract',g) order by t.id desc) from ledger t left join agreements g using(id) join customers x on x.id=t.cid where office or x.account=u),
 'money',(select jsonb_agg(t order by t.id desc) from payments t join bookings r on r.id=t.bid join customers x on x.id=r.cid where office or x.account=u),
 'work',(select jsonb_agg(t order by a) from maintenance t where office),
 'costs',(select jsonb_agg(t order by day desc) from expenses t where office),
 'users',(select jsonb_agg(t order by email) from profiles t where boss),
 'log',(select jsonb_agg(s) from (select id,actor,action,record,at from history where boss order by id desc limit 100)s)
 ) into result;return result;
 end if;
 if u is null or (not office and op not in ('customer','book')) then raise exception 'Sign in with the required role.';end if;
 -- Serialize office writes for a single small branch. Re-read after obtaining the lock.
 perform pg_advisory_xact_lock(873443);
 if not exists(select from profiles where id=u and active and access=me.access) then raise exception 'Access changed. Sign in again.'; end if;
 if op='access' and boss then
 update profiles set access=p->>'access',active=(p->>'active')::boolean where email=lower(p->>'email') and access<>'Owner' and p->>'access' in ('Customer','Staff') returning id into target;
 if not found then raise exception 'Use a registered, verified non-owner email.';end if;
 elsif op='customer' then
 if k is null then
 insert into customers(account,name,phone,cnic,licence) values(case when not office then u end,p->>'name',p->>'phone',p->>'cnic',p->>'licence') returning id into k;
 else
 update customers set name=p->>'name',phone=p->>'phone',cnic=p->>'cnic',licence=p->>'licence' where id=k and (office or account=u);
 if not found then raise exception 'Profile unavailable.';end if;
 end if;
 elsif op='vehicle' and boss then
 if k is null then
 insert into vehicles(plate,make,model,kind,gear,seats,rate,deposit,km) values(upper(p->>'plate'),p->>'make',p->>'model',p->>'kind',p->>'gear',(p->>'seats')::int,(p->>'rate')::int,(p->>'deposit')::int,odo) returning id into k;
 else
 if p->>'enabled'='false' and exists(select from bookings where vid=k and state in ('Confirmed','Active')) then raise exception 'Resolve existing reservations first.';end if;
 update vehicles set plate=upper(p->>'plate'),make=p->>'make',model=p->>'model',kind=p->>'kind',gear=p->>'gear',seats=(p->>'seats')::int,rate=(p->>'rate')::int,deposit=(p->>'deposit')::int,km=odo,enabled=(p->>'enabled')::boolean where id=k and km<=odo;
 if not found then raise exception 'Check the vehicle and current odometer.';end if;
 end if;
 elsif op='delete' and boss then delete from vehicles where id=k returning to_jsonb(vehicles.*) into oldrow;
 elsif op='book' or op in ('edit','confirm','cancel','agree','out','back','pay') then
 if op<>'book' then
 select * into strict b from ledger where id=k;oldrow:=to_jsonb(b);
 if op='confirm' then v:=b.vid;l:=b.a;h:=b.z;end if;
 end if;
 if op in ('book','confirm','edit') then
 if op='book' and not office and not exists(select from customers where id=c and account=u) then raise exception 'Complete your profile first.';end if;
 if op='confirm' and b.state<>'Pending' or op='edit' and (b.state not in ('Pending','Confirmed') or exists(select from agreements where id=k) or exists(select from payments where bid=k)) then raise exception 'Booking is locked.';end if;
 select * into strict car from vehicles where id=v;
 if not car.enabled or blocked(v,l,h,case when op='book' then 0 else k end) then raise exception 'Unavailable for these dates. Check reservations and service work.';end if;
 if h<=l or h<=localtimestamp or (op<>'confirm' and l<localtimestamp-interval '5 minutes') then raise exception 'Check pickup and return times.';end if;
 if op='book' then insert into bookings(cid,vid,a,z,rate,deposit) values(c,v,l,h,car.rate,car.deposit) returning id into k;
 elsif op='edit' then update bookings set vid=v,a=l,z=h,rate=car.rate,deposit=car.deposit where id=k;
 else update bookings set state='Confirmed' where id=k;end if;
 elsif op='cancel' and b.state in ('Pending','Confirmed') and b.paid=0 and b.held=0 then update bookings set state='Cancelled' where id=k;
 elsif op='agree' and b.state='Confirmed' then insert into agreements(id,terms) values(k,p->>'terms');
 elsif op in ('out','back') then
 if l is null or l>localtimestamp or odo is null or fuel is null or nullif(trim(p->>'notes'),'') is null then raise exception 'Check time, mileage, fuel and condition.'; end if;
 update vehicles set km=odo where id=b.vid and km<=odo;
 if not found then raise exception 'Mileage cannot decrease.';end if;
 if op='out' and b.state='Confirmed' and l>=b.a and l<b.z and localtimestamp<b.z and not blocked(b.vid,l,b.z,k) and not exists(select from bookings where vid=b.vid and state='Active') then
 update agreements set departure=l,kmout=odo,fuelout=fuel,notesout=p->>'notes' where id=k;
 if not found then raise exception 'Create the agreement first.';end if;
 update bookings set state='Active' where id=k;
 elsif op='back' and b.state='Active' then
 update agreements set arrival=l,kmin=odo,fuelin=fuel,notesin=p->>'notes',extra=(p->>'extra')::int,reason=p->>'reason' where id=k;
 update bookings set state='Returned' where id=k;
 else raise exception 'Check the rental state, pickup window and service restrictions.';end if;
 elsif op='pay' and b.state in ('Confirmed','Active','Returned') then
 if n>(case p->>'kind' when 'Rent' then b.balance when 'Deposit' then b.deposit-b.held else b.held end) then raise exception 'Amount exceeds the remaining balance or deposit.';end if;
 insert into payments(bid,amount,kind,method,reference,day,token) values(k,n,p->>'kind',p->>'method',p->>'reference',(p->>'day')::date,(p->>'token')::uuid);
 else raise exception 'Action unavailable. Check booking status and payments.';end if;
 elsif op='expense' then
 insert into expenses(vid,kind,notes,day,amount,token) values(v,p->>'kind',p->>'notes',(p->>'day')::date,n,(p->>'token')::uuid) returning id into k;
 elsif op='service' then
 if blocked(v,l,h) then raise exception 'Service overlaps another commitment.';end if;
 insert into maintenance(vid,kind,provider,notes,a,z,cost) values(v,p->>'kind',p->>'provider',p->>'notes',l,h,n) returning id into k;
 elsif op in ('start','finish') then
 select * into strict m from maintenance where id=k;
 if op='start' and m.state='Scheduled' and m.a<=localtimestamp and not blocked(m.vid,localtimestamp,greatest(m.z,localtimestamp+interval '1 minute'),0,k) then
 update maintenance set state='In progress' where id=k;
 elsif op='finish' and m.state='In progress' and nullif(trim(p->>'notes'),'') is not null then
 update maintenance set state='Completed',finished=localtimestamp,cost=n,details=p->>'notes' where id=k;
 if n>0 then insert into expenses(vid,service,kind,notes,amount,day,token) values(m.vid,k,'Maintenance',p->>'notes',n,current_date,gen_random_uuid());end if;
 else raise exception 'Check service start, current state and vehicle availability.';end if;
 else raise exception 'Permission denied.';end if;
 insert into history(actor,action,record,changes) values(u,op,coalesce(target::text,k::text),jsonb_build_object('before',oldrow,'after',p-'cnic'-'licence'-'phone'-'name'));
 return to_jsonb(k);
exception when unique_violation then raise exception 'Duplicate entry. Check existing records before retrying.';
 when foreign_key_violation then raise exception 'Linked records must be kept. Disable the vehicle instead.';
 when check_violation or not_null_violation or invalid_text_representation or numeric_value_out_of_range then raise exception 'Check required fields, amounts, dates and formats.';
 when no_data_found then raise exception 'Record unavailable. Refresh and retry.';
end $$;
revoke all on function public.rental(text,jsonb) from public;
grant execute on function public.rental(text,jsonb) to anon,authenticated;
reset search_path;
