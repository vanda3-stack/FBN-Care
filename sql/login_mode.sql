-- Direct login accounts never have a device waiting for approval. Previously
-- approved browsers keep working. Other old sessions must sign in again.
grant select(user_id) on care_ops.direct_staff to authenticated;
create policy own_login_mode on care_ops.direct_staff for select to authenticated
 using (user_id=(select auth.uid()) or (select public.care_manager()));

create or replace function public.care_check_browser() returns table(device_code text,verified boolean)
language plpgsql security invoker set search_path='' as $$
declare sid uuid:=(auth.jwt()->>'session_id')::uuid;
begin
 if exists(select from care_ops.direct_staff ds where ds.user_id=auth.uid()) then
  return query select null::text,coalesce(public.care_verified(),false);
  return;
 end if;
 if sid is null or public.care_browser_hash() is null then raise exception 'Missing browser or session';end if;
 return query insert into public.care_devices as d(session_id) values(sid)
 on conflict(user_id,browser_hash) do update set session_id=excluded.session_id
 returning upper(left(replace(d.id::text,'-',''),12)),d.approved;
end $$;

create or replace function public.care_accounts(task text,payload jsonb default '{}') returns jsonb
language plpgsql security invoker set search_path='' as $$
declare result jsonb;
begin
 result := care_ops.manage_accounts(task,payload);
 if task='list' then
   return coalesce((select jsonb_agg(row_data||jsonb_build_object('direct_login', ds.user_id is not null)
                                order by idx)
    from jsonb_array_elements(result) with ordinality as t(row_data,idx)
    left join care_ops.direct_staff ds on ds.user_id=(row_data->>'id')::uuid),'[]'::jsonb);
 end if;
 return result;
end $$;
revoke all on function public.care_accounts(text,jsonb),public.care_check_browser() from public,anon;
grant execute on function public.care_accounts(text,jsonb),public.care_check_browser() to authenticated;
notify pgrst,'reload schema';
