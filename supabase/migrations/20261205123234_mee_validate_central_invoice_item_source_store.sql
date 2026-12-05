create or replace function public.set_invoice_item_source_store()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_invoice public.invoices%rowtype; v_billing_store public.stores%rowtype; v_source_store public.stores%rowtype; v_allowed_store_ids uuid[];
begin
 select * into v_invoice from public.invoices where id=new.invoice_id;
 if not found then raise exception 'Invoice not found for invoice item'; end if;
 if new.source_store_id is null then new.source_store_id:=v_invoice.store_id; end if;
 if new.source_store_id=v_invoice.store_id then return new; end if;
 select * into v_billing_store from public.stores where id=v_invoice.store_id;
 select * into v_source_store from public.stores where id=new.source_store_id;
 if v_source_store.id is null or v_source_store.business_id<>v_invoice.business_id then raise exception 'Invoice item source store must belong to the same business'; end if;
 select array_agg(value::uuid) into v_allowed_store_ids from jsonb_array_elements_text(coalesce(v_billing_store.settings->'central_billing_source_store_ids','[]'::jsonb));
 if v_billing_store.category<>'electrical_electronics' or coalesce((v_billing_store.settings->>'central_billing_enabled')::boolean,false) is not true
  or not (new.source_store_id=any(coalesce(v_allowed_store_ids,array[]::uuid[]))) or not public.is_mee_super_admin(v_invoice.business_id) then
  raise exception 'Cross-store invoice item attribution is only allowed for authorized central billing';
 end if;
 return new;
end; $$;
revoke all on function public.set_invoice_item_source_store() from public,anon,authenticated;
