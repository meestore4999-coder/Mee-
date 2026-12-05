create or replace function public.get_mee_store_sales_summary()
returns table(store_id uuid,invoice_count bigint,sales_amount numeric,outstanding_amount numeric)
language sql stable security definer set search_path=public,pg_temp as $$
 select ii.source_store_id,count(distinct i.id)::bigint,coalesce(sum(ii.line_total),0)::numeric,
 coalesce(sum(case when i.total_amount>0 then i.balance_due*(ii.line_total/i.total_amount) else 0 end),0)::numeric
 from public.invoice_items ii join public.invoices i on i.id=ii.invoice_id and i.status='final'
 where public.has_store_access(ii.source_store_id)
 group by ii.source_store_id
$$;
revoke all on function public.get_mee_store_sales_summary() from public,anon;
grant execute on function public.get_mee_store_sales_summary() to authenticated;
