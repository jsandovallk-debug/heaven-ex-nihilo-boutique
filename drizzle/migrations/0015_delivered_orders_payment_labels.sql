ALTER TABLE public.orders ADD COLUMN payment_method_label text;
CREATE FUNCTION public.capture_order_payment_label() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 SELECT coalesce(nullif(m->>'label',''),NEW.payment_method) INTO NEW.payment_method_label FROM public.store_settings s CROSS JOIN LATERAL jsonb_array_elements(s.payment_methods) m WHERE s.id=true AND m->>'id'=NEW.payment_method LIMIT 1;
 NEW.payment_method_label := coalesce(NEW.payment_method_label, NEW.payment_method); RETURN NEW; END $$;
CREATE TRIGGER capture_order_payment_label BEFORE INSERT ON public.orders FOR EACH ROW EXECUTE FUNCTION public.capture_order_payment_label();
UPDATE public.orders o SET payment_method_label=coalesce((SELECT nullif(m->>'label','') FROM public.store_settings s CROSS JOIN LATERAL jsonb_array_elements(s.payment_methods) m WHERE s.id=true AND m->>'id'=o.payment_method LIMIT 1),o.payment_method) WHERE payment_method_label IS NULL;
CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid,p_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v_old text; v_items jsonb; v_owner uuid;
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'NOT_ADMIN'; END IF;
 IF p_status NOT IN ('pendiente','verificado','enviado','entregado','cancelado') THEN RAISE EXCEPTION 'INVALID_STATUS'; END IF;
 SELECT status,items,user_id INTO v_old,v_items,v_owner FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;
 IF v_old=p_status THEN RETURN; END IF;
 IF v_old='cancelado' THEN RAISE EXCEPTION 'ORDER_CANCELLED'; END IF;
 IF v_old='entregado' THEN RAISE EXCEPTION 'ORDER_DELIVERED'; END IF;
 IF v_owner=auth.uid() AND p_status IN ('verificado','enviado','entregado') THEN RAISE EXCEPTION 'OWN_ORDER'; END IF;
 IF p_status='entregado' AND v_old<>'enviado' THEN RAISE EXCEPTION 'DELIVERY_REQUIRES_SHIPPED'; END IF;
 IF p_status='cancelado' THEN UPDATE public.product_variants v SET stock=v.stock+r.quantity FROM (SELECT (l->>'variantId')::uuid AS variant_id,sum((l->>'quantity')::integer)::integer AS quantity FROM jsonb_array_elements(v_items) l WHERE (l->>'variantId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' GROUP BY 1) r WHERE v.id=r.variant_id; END IF;
 UPDATE public.orders SET status=p_status WHERE id=p_order_id;
END $$;
DO $$ DECLARE d text; BEGIN SELECT pg_get_functiondef('public.admin_customer_directory(text,text,integer,integer)'::regprocedure) INTO d; d:=replace(d,'''verificado'',''enviado''','''verificado'',''enviado'',''entregado'''); EXECUTE d; END $$;