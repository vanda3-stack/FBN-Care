-- Administration is limited to the authenticated admin on an approved device.
-- Only application staff accounts are managed. Never return password hashes.
grant usage on schema care_ops to authenticated;
create function care_ops.manage_accounts(task text, payload jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 target uuid := (payload->>'id')::uuid;
 addr text := lower(trim(payload->>'email'));
 fullname text := trim(payload->>'name');
 pass text := payload->>'password';
 assignment jsonb;
 stamp timestamptz := clock_timestamp();
 rec record;
begin
 if auth.uid() is null or not public.care_manager() then raise exception 'admin_required' using errcode='42501'; end if;
 if task='list' then
  return coalesce((select jsonb_agg(jsonb_build_object(
   'id',u.id,'name',s.staff_name,'email',u.email,'active',s.enabled,'roles',s.roles,'last',u.last_sign_in_at,
   'devices',coalesce((select jsonb_agg(jsonb_build_object('id',d.id,'approved',d.approved,'created',d.created_at) order by d.created_at desc)
      from public.care_devices d where d.user_id=u.id),'[]'::jsonb)) order by s.staff_name)
   from auth.users u join (select user_id,min(staff_name) staff_name,bool_or(active) enabled,
     jsonb_agg(jsonb_build_object('duty',duty,'scope',scope) order by scope,duty) roles
     from public.care_staff group by user_id having not bool_or(duty='Admin')) s on s.user_id=u.id),'[]'::jsonb);
 end if;
 if task not in ('create','save','delete','approve','revoke') or task is null then raise exception 'invalid_command'; end if;
 if task<>'create' then
  select * into rec from auth.users where id=target for update;
  if not found or target=auth.uid() or not exists(select from public.care_staff where user_id=target)
    or exists(select from public.care_staff where user_id=target and duty='Admin')
    or rec.email !~* '^[^@]+@fe[.]edu[.]vn$' then raise exception 'invalid_target'; end if;
  if task in ('approve','revoke') then
   update public.care_devices set approved=(task='approve') where id=(payload->>'device')::uuid and user_id=target;
   if not found then raise exception 'invalid_device';end if;
   return 'true'::jsonb;
  end if;
  if task='delete' then
   -- Disable the original identity, releasing the email while retaining authorship of historical records.
   delete from public.care_staff where user_id=target;
   delete from public.care_devices where user_id=target;
   delete from auth.sessions where user_id=target;
   delete from auth.identities where user_id=target;
   update auth.users set banned_until='infinity',encrypted_password=null,deleted_at=stamp,
    email='removed-'||target::text||'@fbn-care.invalid',raw_user_meta_data='{}'::jsonb,
    recovery_token='',email_change='',email_change_token_new='',email_change_token_current='',updated_at=stamp where id=target;
   return 'true'::jsonb;
  end if;
 end if;
 if addr is null or addr !~ '^[a-z0-9._+-]+@fe[.]edu[.]vn$' or length(addr)>160
  or coalesce(length(fullname),0) not between 2 and 100 or jsonb_typeof(payload->'roles') is distinct from 'array'
  or jsonb_array_length(payload->'roles') not between 1 and 60 then raise exception 'check_fields';end if;
 if (task='create' or coalesce(pass,'')<>'') and coalesce(octet_length(pass),0) not between 6 and 72 then raise exception 'invalid_password';end if;
 if task='create' then
  target:=gen_random_uuid();
  insert into auth.users(instance_id,id,aud,role,email,encrypted_password,email_confirmed_at,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,confirmation_token,recovery_token,email_change_token_new,email_change,email_change_token_current,phone_change,phone_change_token,reauthentication_token,is_sso_user,is_anonymous,is_super_admin)
   values('00000000-0000-0000-0000-000000000000',target,'authenticated','authenticated',addr,extensions.crypt(pass,extensions.gen_salt('bf',10)),stamp,jsonb_build_object('provider','email','providers',array['email']),jsonb_build_object('full_name',fullname,'sub',target,'email',addr),stamp,stamp,'','','','','','','','',false,false,false);
  insert into auth.identities(provider_id,user_id,identity_data,provider,created_at,updated_at)
   values(target::text,target,jsonb_build_object('sub',target,'email',addr,'email_verified',true,'phone_verified',false),'email',stamp,stamp);
 else
  if addr<>rec.email or coalesce(pass,'')<>'' or (payload->>'active')::boolean is not true then
   delete from public.care_devices where user_id=target;
   delete from auth.sessions where user_id=target;
  end if;
  update auth.users set email=addr,updated_at=stamp,
   encrypted_password=case when coalesce(pass,'')='' then encrypted_password else extensions.crypt(pass,extensions.gen_salt('bf',10)) end,
   raw_user_meta_data=coalesce(raw_user_meta_data,'{}')||jsonb_build_object('full_name',fullname,'email',addr)
   where id=target;
  update auth.identities set identity_data=identity_data||jsonb_build_object('email',addr),updated_at=stamp where user_id=target and provider='email';
  delete from public.care_staff where user_id=target;
 end if;
 for assignment in select * from jsonb_array_elements(payload->'roles') loop
  if (assignment->>'duty') not in ('GVCN','GVBM','CTHĐ','Khối trưởng') then raise exception 'invalid_duty';end if;
  insert into public.care_staff(user_id,staff_name,duty,scope,active)
  values(target,fullname,assignment->>'duty',upper(trim(assignment->>'scope')),coalesce((payload->>'active')::boolean,false));
 end loop;
 return 'true'::jsonb;
end $$;
revoke all on function care_ops.manage_accounts(text,jsonb) from public,anon;
grant execute on function care_ops.manage_accounts(text,jsonb) to authenticated;
create function public.care_accounts(task text,payload jsonb default '{}') returns jsonb
language sql security invoker set search_path='' as $$select care_ops.manage_accounts(task,payload)$$;
revoke all on function public.care_accounts(text,jsonb) from public,anon;
grant execute on function public.care_accounts(text,jsonb) to authenticated;
