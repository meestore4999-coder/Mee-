-- MEE: retain saved draft bills and require audited cancellation for stock release.
-- Existing create_mee_invoice/create_mee_central_invoice already reserve stock for drafts.

create or replace function public.cancel_mee_draft_invoice(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_invoice public.invoices%rowtype;
  v_item record;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select * into v_invoice
  from public.invoices
  where id = p_invoice_id
  for update;

  if not found then
    raise exception 'Saved bill not found';
  end if;
  if v_invoice.status <> 'draft' then
    raise exception 'Only saved draft bills can be cancelled here';
  end if;
  if not public.can_manage_store(v_invoice.store_id) then
    raise exception 'Not authorized for this billing store';
  end if;

  -- Release only stock movements actually held by this invoice.
  -- Source store_id is retained, including central-billing source stores.
  for v_item in
    select store_id, product_id, sum(-quantity_delta) as qty, max(unit_cost) as unit_cost
    from public.inventory_movements
    where reference_type = 'invoice'
      and reference_id = p_invoice_id
      and movement_type = 'order_hold'
      and quantity_delta < 0
    group by store_id, product_id
    order by store_id, product_id
  loop
    perform pg_advisory_xact_lock(
      hashtextextended(v_item.store_id::text || ':' || v_item.product_id::text, 0)
    );

    update public.inventory_balances
    set quantity = quantity + v_item.qty, updated_at = now()
    where store_id = v_item.store_id
      and product_id = v_item.product_id
      and variant_id is null;

    if not found then
      insert into public.inventory_balances(store_id, product_id, variant_id, quantity, updated_at)
      values(v_item.store_id, v_item.product_id, null, v_item.qty, now());
    end if;

    insert into public.inventory_movements(
      store_id, product_id, movement_type, quantity_delta, unit_cost,
      reference_type, reference_id, notes, created_by
    )
    values(
      v_item.store_id, v_item.product_id, 'order_release', v_item.qty, v_item.unit_cost,
      'draft_invoice_cancel', p_invoice_id,
      'Saved bill cancelled; reserved stock released with audit trail', auth.uid()
    );
  end loop;

  update public.invoices
  set status = 'cancelled', updated_at = now()
  where id = p_invoice_id and status = 'draft';

  if not found then
    raise exception 'Bill status changed; refresh and try again';
  end if;

  insert into public.audit_logs(
    business_id, store_id, actor_id, action, entity_type, entity_id, details
  )
  values(
    v_invoice.business_id, v_invoice.store_id, auth.uid(),
    'draft_invoice_cancelled', 'invoice', p_invoice_id::text,
    jsonb_build_object(
      'invoice_no', v_invoice.invoice_no,
      'stock_deducted', v_invoice.stock_deducted,
      'stock_release_reference', 'draft_invoice_cancel'
    )
  );
end;
$$;

revoke all on function public.cancel_mee_draft_invoice(uuid) from public, anon;
grant execute on function public.cancel_mee_draft_invoice(uuid) to authenticated;

-- Block physical deletion through the legacy RPC. The replacement RPC above
-- performs a transactional stock release and retains the invoice/audit record.
create or replace function public.delete_mee_draft_invoice(p_invoice_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  raise exception 'Saved bills cannot be deleted. Use Cancel Bill to release stock with an audit trail.';
end;
$$;

revoke all on function public.delete_mee_draft_invoice(uuid) from public, anon, authenticated;
