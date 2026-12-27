CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_old text; v_items jsonb; v_steps text[] := ARRAY['pendiente','verificado','enviado','entregado'];
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'NOT_ADMIN'; END IF;
 IF p_status NOT IN ('pendiente','verificado','enviado','entregado','cancelado') THEN RAISE EXCEPTION 'INVALID_STATUS'; END IF;
 SELECT status,items INTO v_old,v_items FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;
 IF v_old=p_status THEN RETURN; END IF;
 IF v_old='cancelado' THEN RAISE EXCEPTION 'ORDER_CANCELLED'; END IF;
 IF v_old='entregado' THEN RAISE EXCEPTION 'ORDER_DELIVERED'; END IF;
 IF p_status<>'cancelado' AND abs(array_position(v_steps,p_status)-array_position(v_steps,v_old)) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'STEP_REQUIRED'; END IF;
 IF p_status='cancelado' THEN UPDATE public.product_variants v SET stock=v.stock+r.quantity FROM (SELECT (l->>'variantId')::uuid AS variant_id,sum((l->>'quantity')::integer)::integer AS quantity FROM jsonb_array_elements(v_items) l WHERE (l->>'variantId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' GROUP BY 1) r WHERE v.id=r.variant_id; END IF;
 UPDATE public.orders SET status=p_status WHERE id=p_order_id;
END $function$;

CREATE OR REPLACE FUNCTION public.delete_cancelled_order(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_status text; v_proof text; v_designs jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'NOT_ADMIN'; END IF;
 SELECT status,proof_path INTO v_status,v_proof FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;
 IF v_status<>'cancelado' THEN RAISE EXCEPTION 'ORDER_NOT_CANCELLED'; END IF;
 WITH gone AS (
   DELETE FROM public.customization_designs WHERE order_id=p_order_id
   RETURNING file_path, second_file_path
 )
 SELECT coalesce(jsonb_agg(x.p),'[]'::jsonb) INTO v_designs FROM (
   SELECT file_path AS p FROM gone
   UNION ALL
   SELECT second_file_path FROM gone WHERE second_file_path IS NOT NULL
 ) x;
 DELETE FROM public.orders WHERE id=p_order_id;
 RETURN jsonb_build_object('proof_path',v_proof,'design_paths',v_designs);
END $function$;

REVOKE ALL ON FUNCTION public.delete_cancelled_order(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.delete_cancelled_order(uuid) TO authenticated, service_role;