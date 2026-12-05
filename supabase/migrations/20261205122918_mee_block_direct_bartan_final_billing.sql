begin;
alter function public.create_mee_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text)
rename to create_mee_invoice_before_central_guard;
revoke all on function public.create_mee_invoice_before_central_guard(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text)
from public,anon,authenticated;
create function public.create_mee_invoice(
 p_store_id uuid,p_customer_id uuid,p_customer_name text,p_customer_phone text,p_items jsonb,
 p_discount numeric default 0,p_bill_status public.document_status default 'draft',
 p_method public.payment_method default 'credit',p_amount_received numeric default 0,
 p_payment_reference text default null,p_upi_confirmed boolean default false,p_notes text default null
) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_category public.store_category;
begin
 select category into v_category from public.stores where id=p_store_id and is_active;
 if not found then raise exception 'Store not found or inactive'; end if;
 if coalesce(p_bill_status,'draft'::public.document_status)='final' and v_category='utensils_hardware' then
  raise exception 'Bartan Store final bills must be issued from Mahesh Electrical Central Billing';
 end if;
 return public.create_mee_invoice_before_central_guard(p_store_id,p_customer_id,p_customer_name,p_customer_phone,p_items,p_discount,p_bill_status,p_method,p_amount_received,p_payment_reference,p_upi_confirmed,p_notes);
end; $$;
revoke all on function public.create_mee_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text) from public,anon;
grant execute on function public.create_mee_invoice(uuid,uuid,text,text,jsonb,numeric,public.document_status,public.payment_method,numeric,text,boolean,text) to authenticated;
commit;
