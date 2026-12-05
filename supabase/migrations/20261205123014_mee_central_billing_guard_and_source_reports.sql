begin;

-- Prevent the Bartan store from issuing its own final invoice. Drafts can still
-- be managed there; all Bartan final invoices must be created by the Electrical
-- Central Billing workflow.
alter function public.create_mee_invoice(
 uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text
) rename to create_mee_invoice_before_central_guard;

revoke all on function public.create_mee_invoice_before_central_guard(
 uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text
) from public,anon,authenticated;

create function public.create_mee_invoice(
 p_store_id uuid,p_customer_id uuid,p_customer_name text,p_customer_phone text,p_items jsonb,
 p_discount numeric default 0,p_bill_status public.document_status default 'draft',
 p_method public.payment_method default 'credit',p_amount_received numeric default 0,
 p_payment_reference text default null,p_upi_confirmed boolean default false,p_notes text default null
) returns uuid
language plpgsql security definer set search_path=public,pg_temp as $$
declare v_category public.store_category;
begin
 select category into v_category from public.stores where id=p_store_id and is_active;
 if not found then raise exception 'Store not found or inactive'; end if;
 if coalesce(p_bill_status,'draft'::public.document_status)='final' and v_category='utensils_hardware' then
  raise exception 'Bartan Store final bills must be issued from Mahesh Electrical Central Billing';
 end if;
 return public.create_mee_invoice_before_central_guard(
  p_store_id,p_customer_id,p_customer_name,p_customer_phone,p_items,p_discount,p_bill_status,
  p_method,p_amount_received,p_payment_reference,p_upi_confirmed,p_notes
 );
end; $$;
revoke all on function public.create_mee_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text) from public,anon;
grant execute on function public.create_mee_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text) to authenticated;

-- Source-store summary includes both normal invoices and Central Electrical
-- invoices; every invoice line is attributed to the store that owns the stock.
create or replace function public.get_mee_store_sales_summary()
returns table(store_id uuid,invoice_count bigint,sales_amount numeric,outstanding_amount numeric)
language sql stable security definer set search_path=public,pg_temp as $$
 select ii.source_store_id,
        count(distinct i.id)::bigint,
        coalesce(sum(ii.line_total),0)::numeric,
        coalesce(sum(case when i.total_amount>0 then i.balance_due*(ii.line_total/i.total_amount) else 0 end),0)::numeric
 from public.invoice_items ii
 join public.invoices i on i.id=ii.invoice_id and i.status='final'
 join public.stores s on s.id=ii.source_store_id
 where public.has_store_access(ii.source_store_id)
 group by ii.source_store_id
$$;
revoke all on function public.get_mee_store_sales_summary() from public,anon;
grant execute on function public.get_mee_store_sales_summary() to authenticated;

commit;
