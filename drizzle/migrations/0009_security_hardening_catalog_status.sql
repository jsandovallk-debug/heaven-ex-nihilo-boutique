-- 1. A caller can only check their own role.
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  select coalesce(_user_id = auth.uid(), false) and exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;

-- 2. Sizes and photos of hidden garments are readable by admins only.
DROP POLICY "Anyone reads sizes" ON public.product_variants;
CREATE POLICY "Visitors read sizes of published products" ON public.product_variants
  FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published));
CREATE POLICY "Signed-in read sizes of published products, admins all" ON public.product_variants
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published)
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );

DROP POLICY "Anyone reads product images" ON public.product_images;
CREATE POLICY "Visitors read images of published products" ON public.product_images
  FOR SELECT TO anon
  USING (EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published));
CREATE POLICY "Signed-in read images of published products, admins all" ON public.product_images
  FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.is_published)
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'))
  );

-- 3. Operational status that only admins may read.
CREATE TABLE public.store_admin_status (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  bcv_error text
);
GRANT SELECT ON public.store_admin_status TO authenticated;
GRANT ALL ON public.store_admin_status TO service_role;
ALTER TABLE public.store_admin_status ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read store status" ON public.store_admin_status
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin')));
INSERT INTO public.store_admin_status (id, bcv_error)
  SELECT true, (SELECT s.bcv_error FROM public.store_settings s WHERE s.id LIMIT 1);
UPDATE public.store_settings SET bcv_error = NULL WHERE bcv_error IS NOT NULL;
COMMENT ON COLUMN public.store_settings.bcv_error IS 'DEPRECATED: replaced by store_admin_status.bcv_error (admin-only)';

-- 4. Cancelling returns every unit, also when a size appears on several lines.
CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  v_old text;
  v_items jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;
  IF p_status NOT IN ('pendiente', 'verificado', 'enviado', 'cancelado') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;
  SELECT status, items INTO v_old, v_items FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;
  IF v_old = p_status THEN
    RETURN;
  END IF;
  IF v_old = 'cancelado' THEN
    RAISE EXCEPTION 'ORDER_CANCELLED';
  END IF;
  IF p_status = 'cancelado' THEN
    UPDATE public.product_variants v
      SET stock = v.stock + r.quantity
      FROM (
        SELECT (l->>'variantId')::uuid AS variant_id, sum((l->>'quantity')::integer)::integer AS quantity
        FROM jsonb_array_elements(v_items) AS l
        WHERE (l->>'variantId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        GROUP BY 1
      ) AS r
      WHERE v.id = r.variant_id;
  END IF;
  UPDATE public.orders SET status = p_status WHERE id = p_order_id;
END;
$$;