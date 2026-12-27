CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old text;
  v_items jsonb;
  v_owner uuid;
BEGIN
  IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;
  IF p_status NOT IN ('pendiente', 'verificado', 'enviado', 'cancelado') THEN
    RAISE EXCEPTION 'INVALID_STATUS';
  END IF;
  SELECT status, items, user_id INTO v_old, v_items, v_owner
    FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'ORDER_NOT_FOUND';
  END IF;
  IF v_old = p_status THEN
    RETURN;
  END IF;
  IF v_old = 'cancelado' THEN
    RAISE EXCEPTION 'ORDER_CANCELLED';
  END IF;
  -- An admin never approves a purchase made with their own account: another admin must do it.
  IF v_owner = auth.uid() AND p_status IN ('verificado', 'enviado') THEN
    RAISE EXCEPTION 'OWN_ORDER';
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
REVOKE EXECUTE ON FUNCTION public.set_order_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_order_status(uuid, text) TO authenticated;