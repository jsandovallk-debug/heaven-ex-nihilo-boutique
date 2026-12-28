CREATE OR REPLACE FUNCTION public.capture_order_delivery() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE content jsonb; methods jsonb; method jsonb; carriers jsonb; carrier jsonb;
BEGIN
SELECT site_content, payment_methods INTO content, methods FROM public.store_settings WHERE id=true FOR SHARE;
IF NEW.delivery_mode NOT IN ('office','home','pickup') OR length(NEW.delivery_notes)>500 THEN RAISE EXCEPTION 'DELIVERY_INVALID'; END IF;
IF jsonb_typeof(methods)='array' THEN SELECT m INTO method FROM jsonb_array_elements(methods) m WHERE m->>'id'=NEW.payment_method LIMIT 1; END IF;
IF coalesce(method->>'pickupOnly','false')='true' AND NEW.delivery_mode<>'pickup' THEN RAISE EXCEPTION 'PAYMENT_PICKUP_ONLY'; END IF;
IF coalesce(method->>'proofRequired','true')='false' THEN NEW.proof_path := ''; NEW.payment_reference := '';
ELSIF coalesce(NEW.proof_path,'') !~ '[^[:space:]]' THEN RAISE EXCEPTION 'PROOF_REQUIRED'; END IF;
IF NEW.delivery_mode='pickup' THEN
IF coalesce(content->'delivery'->>'pickupEnabled','true')='false' THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
NEW.carrier_id := ''; NEW.zoom_office := ''; NEW.shipping_address := ''; NEW.carrier_name := ''; NEW.carrier_tracking_url := ''; NEW.carrier_tracking_label := '';
RETURN NEW;
END IF;
IF NEW.delivery_mode='home' AND coalesce(content->'delivery'->>'homeEnabled','true')='false' THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
carriers := coalesce(content->'delivery'->'carriers','[{"id":"zoom","name":"ZOOM","enabled":true,"trackingUrl":"https://zoom.red/tracking-de-envios-personas/","trackingLabel":"Rastrear envío ZOOM"},{"id":"mrw","name":"MRW","enabled":true},{"id":"tealca","name":"Tealca","enabled":true},{"id":"domesa","name":"Domesa","enabled":true}]'::jsonb);
SELECT c INTO carrier FROM jsonb_array_elements(carriers) c WHERE c->>'id'=NEW.carrier_id AND coalesce(c->>'enabled','true')='true' LIMIT 1;
IF carrier IS NULL THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
IF NEW.delivery_mode='home' THEN NEW.zoom_office := '';
ELSIF length(trim(NEW.zoom_office))<2 THEN RAISE EXCEPTION 'DELIVERY_UNAVAILABLE'; END IF;
NEW.carrier_name := carrier->>'name';
NEW.carrier_tracking_url := coalesce(carrier->>'trackingUrl','');
NEW.carrier_tracking_label := coalesce(nullif(carrier->>'trackingLabel',''),'Rastrear envío ' || NEW.carrier_name);
RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_old text; v_items jsonb; v_tracking text; v_mode text; v_steps text[] := ARRAY['pendiente','verificado','enviado','entregado'];
BEGIN
 IF auth.uid() IS NULL OR NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'NOT_ADMIN'; END IF;
 IF p_status NOT IN ('pendiente','verificado','enviado','entregado','cancelado') THEN RAISE EXCEPTION 'INVALID_STATUS'; END IF;
 SELECT status,items,tracking_number,delivery_mode INTO v_old,v_items,v_tracking,v_mode FROM public.orders WHERE id=p_order_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'ORDER_NOT_FOUND'; END IF;
 IF v_old=p_status THEN RETURN; END IF;
 IF v_old='cancelado' THEN RAISE EXCEPTION 'ORDER_CANCELLED'; END IF;
 IF v_old='entregado' THEN RAISE EXCEPTION 'ORDER_DELIVERED'; END IF;
 IF p_status<>'cancelado' AND abs(array_position(v_steps,p_status)-array_position(v_steps,v_old)) IS DISTINCT FROM 1 THEN RAISE EXCEPTION 'STEP_REQUIRED'; END IF;
 IF p_status='enviado' AND v_mode<>'pickup' AND coalesce(v_tracking,'') !~ '[^[:space:]]' THEN RAISE EXCEPTION 'TRACKING_REQUIRED'; END IF;
 IF p_status='cancelado' THEN UPDATE public.product_variants v SET stock=v.stock+r.quantity FROM (SELECT (l->>'variantId')::uuid AS variant_id,sum((l->>'quantity')::integer)::integer AS quantity FROM jsonb_array_elements(v_items) l WHERE (l->>'variantId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' GROUP BY 1) r WHERE v.id=r.variant_id; END IF;
 UPDATE public.orders SET status=p_status WHERE id=p_order_id;
END $$;

CREATE OR REPLACE FUNCTION public.replace_order_proof(p_order_id uuid, p_user_id uuid, p_path text, p_reference text) RETURNS text LANGUAGE plpgsql SET search_path = public AS $$
DECLARE v_old text;
BEGIN
 SELECT proof_path INTO v_old FROM public.orders WHERE id=p_order_id AND user_id=p_user_id AND status='pendiente' AND proof_path<>'' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'PROOF_NOT_ALLOWED'; END IF;
 UPDATE public.orders SET proof_path=p_path,payment_reference=p_reference WHERE id=p_order_id;
 RETURN v_old;
END $$;