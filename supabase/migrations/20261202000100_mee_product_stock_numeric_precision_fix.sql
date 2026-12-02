-- MEE: widen product and stock numeric precision without changing existing values.
-- Existing rows are preserved; this only removes unnecessarily tight numeric limits.
begin;
alter table public.products
  alter column purchase_price type numeric(20,2) using purchase_price::numeric(20,2),
  alter column selling_price type numeric(20,2) using selling_price::numeric(20,2),
  alter column wholesale_price type numeric(20,2) using wholesale_price::numeric(20,2),
  alter column mrp type numeric(20,2) using mrp::numeric(20,2),
  alter column mrp_price type numeric(20,2) using mrp_price::numeric(20,2),
  alter column tax_rate type numeric(8,3) using tax_rate::numeric(8,3),
  alter column min_stock type numeric(20,3) using min_stock::numeric(20,3);

alter table public.inventory_balances
  alter column quantity type numeric(20,3) using quantity::numeric(20,3);

alter table public.inventory_movements
  alter column quantity_delta type numeric(20,3) using quantity_delta::numeric(20,3),
  alter column unit_cost type numeric(20,2) using unit_cost::numeric(20,2);

notify pgrst, 'reload schema';
commit;
