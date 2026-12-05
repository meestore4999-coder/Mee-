begin;
create or replace function public.is_mee_super_admin(p_business_id uuid)
returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from public.business_members bm where bm.business_id=p_business_id and bm.user_id=auth.uid() and bm.role='super_admin')
$$;
revoke all on function public.is_mee_super_admin(uuid) from public,anon;
grant execute on function public.is_mee_super_admin(uuid) to authenticated;
do $$
declare v_def text;
begin
 v_def:=pg_get_functiondef('public.get_mee_central_billing_catalog(uuid)'::regprocedure);
 v_def:=replace(v_def,'or not public.can_manage_store(p_billing_store_id)','or not public.is_mee_super_admin(v_billing_store.business_id)');
 execute v_def;
 v_def:=pg_get_functiondef('public.create_mee_central_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text)'::regprocedure);
 v_def:=replace(v_def,'or not public.can_manage_store(p_billing_store_id)','or not public.is_mee_super_admin(v_billing_store.business_id)');
 execute v_def;
end $$;
drop policy if exists "invoice items read through invoice store" on public.invoice_items;
drop policy if exists "invoice items read source store" on public.invoice_items;
create policy "invoice items read source store" on public.invoice_items for select
using (
  public.has_store_access(source_store_id)
  or public.is_mee_super_admin((select i.business_id from public.invoices i where i.id=invoice_id))
);
create or replace function public.get_mee_store_sales_summary()
returns table(store_id uuid,invoice_count bigint,sales_amount numeric,outstanding_amount numeric)
language sql stable security definer set search_path=public,pg_temp as $$
 select ii.source_store_id,count(distinct i.id)::bigint,coalesce(sum(ii.line_total),0)::numeric,
 coalesce(sum(case when i.total_amount>0 then i.balance_due*(ii.line_total/i.total_amount) else 0 end),0)::numeric
 from public.invoice_items ii join public.invoices i on i.id=ii.invoice_id and i.status='final'
 join public.stores s on s.id=ii.source_store_id
 where s.business_id in (select bm.business_id from public.business_members bm where bm.user_id=auth.uid())
 and public.has_store_access(ii.source_store_id)
 group by ii.source_store_id
$$;
revoke all on function public.get_mee_store_sales_summary() from public,anon;
grant execute on function public.get_mee_store_sales_summary() to authenticated;
commit;
