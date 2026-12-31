set timezone='Asia/Karachi';
insert into auth.users(id,email) select ('00000000-0000-4000-8000-00000000000'||i)::uuid,lower(r)||'@example.test' from unnest(array['Owner','Staff','Customer']) with ordinality as t(r,i);
insert into vr.profiles(id,email,access) select id,email,initcap(split_part(email,'@',1)) from auth.users;
insert into vr.vehicles(plate,make,model,kind,gear,seats,rate,deposit,km) values
('LEA-2201','Suzuki','Swift','Hatchback','Auto',5,4500,10000,23100),
('LEA-2202','Honda','Civic','Sedan','Auto',5,8500,18000,14500),
('LEA-2203','Kia','Sportage','SUV','Auto',5,12000,20000,10500),
('LEA-2204','Daihatsu','Copen','Convertible','Auto',2,9700,15000,13200),
('LEA-2205','Suzuki','Every','Van','Manual',7,6500,12000,34100),
('LEA-2206','Toyota','Hilux','Pickup','Manual',5,14000,25000,9100);
insert into vr.customers(account,name,phone,cnic,licence) values
('00000000-0000-4000-8000-000000000003','Zara Khan','03000000000','0000000000001','DEMO-01'),
(null,'Sami Ali','03000000001','0000000000002','DEMO-02');
insert into vr.bookings(cid,vid,a,z,rate,deposit,state) values
(1,1,localtimestamp-interval '8 days',localtimestamp-interval '6 days',4500,10000,'Returned'),
(2,5,localtimestamp-interval '1 day',localtimestamp+interval '3 hours',6500,12000,'Active'),
(1,2,localtimestamp+interval '7 days',localtimestamp+interval '9 days',8500,18000,'Confirmed'),
(2,4,localtimestamp+interval '10 days',localtimestamp+interval '12 days',9700,15000,'Pending');
insert into vr.agreements(id,terms,issued,departure,kmout,fuelout,notesout,arrival,kmin,fuelin,notesin)
select id,'Return with a full tank.',a,a,20000,100,'Clean',case when id=1 then z end,case when id=1 then 23100 end,case when id=1 then 100 end,case when id=1 then 'Clean' end from vr.bookings where id<=2;
insert into vr.payments(bid,amount,kind,method,day,token) values(1,9000,'Rent','Cash',current_date-6,gen_random_uuid()),(2,6500,'Rent','Transfer',current_date,gen_random_uuid());
insert into vr.expenses(kind,notes,amount,day,token) values('Office','Printing',1200,current_date,gen_random_uuid());
insert into vr.maintenance(vid,kind,provider,notes,a,z,cost) values(6,'Service','City Garage','Oil change',localtimestamp+interval '5 days',localtimestamp+interval '6 days',3000);
