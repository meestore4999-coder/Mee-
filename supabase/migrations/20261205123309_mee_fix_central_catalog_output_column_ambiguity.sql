create or replace function public.get_mee_central_billing_catalog(p_billing_store_id uuid)
returns table(id uuid,name text,brand text,sku text,barcode text,selling_price numeric,purchase_price numeric,tax_rate numeric,unit text,image_url text,category_id uuid,store_id uuid,store_name text,stock_qty numeric)
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v_billing_store public.stores%rowtype; v_allowed_store_ids uuid[];
begin
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 select s.* into v_billing_store from public.stores s where s.id=p_billing_store_id and s.is_active;
 if not found or v_billing_store.category<>'electrical_electronics' or coalesce((v_billing_store.settings->>'central_billing_enabled')::boolean,false) is not true
  or not public.is_mee_super_admin(v_billing_store.business_id) then raise exception 'Not authorized for central billing'; end if;
 select array_agg(j.value::uuid) into v_allowed_store_ids from jsonb_array_elements_text(coalesce(v_billing_store.settings->'central_billing_source_store_ids','[]'::jsonb)) as j(value);
 return query select p.id,p.name,p.brand,p.sku,p.barcode,p.selling_price,p.purchase_price,p.tax_rate,p.unit,p.image_url,p.category_id,p.store_id,s.name,
  coalesce((select sum(ib.quantity) from public.inventory_balances ib where ib.store_id=p.store_id and ib.product_id=p.id and ib.variant_id is null),0)::numeric
 from public.products p join public.stores s on s.id=p.store_id and s.business_id=v_billing_store.business_id and s.is_active
 where p.is_active and p.store_id=any(coalesce(v_allowed_store_ids,array[]::uuid[])) order by s.created_at,p.name;
end; $$;
revoke all on function public.get_mee_central_billing_catalog(uuid) from public,anon;
grant execute on function public.get_mee_central_billing_catalog(uuid) to authenticated;
