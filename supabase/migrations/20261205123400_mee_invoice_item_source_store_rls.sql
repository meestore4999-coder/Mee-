begin;
drop policy if exists "invoice items read through invoice store" on public.invoice_items;
drop policy if exists "invoice items read source store" on public.invoice_items;
create policy "invoice items read source store" on public.invoice_items for select
using (
  public.has_store_access(source_store_id)
  or public.is_mee_super_admin((select i.business_id from public.invoices i where i.id=invoice_id))
);
commit;
