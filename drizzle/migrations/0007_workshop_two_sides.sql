ALTER TABLE public.products ADD COLUMN customization_both_price numeric CHECK (customization_both_price >= 0);
ALTER TABLE public.customization_designs ADD COLUMN second_file_path text UNIQUE, ADD COLUMN second_file_name text, ADD COLUMN second_x numeric, ADD COLUMN second_y numeric, ADD COLUMN second_width numeric, ADD COLUMN second_notes text;
ALTER TABLE public.customization_designs ADD CONSTRAINT second_design_complete CHECK ((second_file_path IS NULL AND second_file_name IS NULL AND second_x IS NULL AND second_y IS NULL AND second_width IS NULL AND second_notes IS NULL) OR (second_file_path IS NOT NULL AND second_file_name IS NOT NULL AND second_x IS NOT NULL AND second_x BETWEEN 15 AND 85 AND second_y IS NOT NULL AND second_y BETWEEN 15 AND 85 AND second_width IS NOT NULL AND second_width BETWEEN 10 AND 55 AND second_notes IS NOT NULL AND length(second_notes)<=500));
CREATE OR REPLACE FUNCTION public.place_order(p_order jsonb) RETURNS void LANGUAGE plpgsql SET search_path TO 'public' AS $function$
DECLARE v_line jsonb; v_rows integer; v_design public.customization_designs%ROWTYPE; v_product public.products%ROWTYPE; v_qty integer; v_price numeric; v_items jsonb := '[]'::jsonb; v_total numeric := 0;
BEGIN
IF nullif(p_order->>'user_id','') IS NULL THEN RAISE EXCEPTION 'ACCOUNT_REQUIRED'; END IF;
FOR v_line IN SELECT * FROM jsonb_array_elements(p_order->'items') LOOP
v_qty := (v_line->>'quantity')::integer; IF v_qty IS NULL OR v_qty < 1 OR v_qty>50 THEN RAISE EXCEPTION 'INVALID_QUANTITY'; END IF;
SELECT p.* INTO v_product FROM public.products p JOIN public.product_variants v ON v.product_id=p.id WHERE v.id=(v_line->>'variantId')::uuid FOR SHARE OF p;
IF NOT FOUND OR NOT v_product.is_published THEN RAISE EXCEPTION 'PRODUCT_UNAVAILABLE'; END IF;
v_price := v_product.price;
IF nullif(v_line->>'designId','') IS NOT NULL THEN
SELECT * INTO v_design FROM public.customization_designs WHERE id=(v_line->>'designId')::uuid AND user_id=(p_order->>'user_id')::uuid AND variant_id=(v_line->>'variantId')::uuid AND order_id IS NULL FOR UPDATE;
IF NOT FOUND OR NOT v_product.customization_enabled THEN RAISE EXCEPTION 'DESIGN_UNAVAILABLE'; END IF;
IF v_design.second_file_path IS NOT NULL THEN
IF v_product.customization_both_price IS NULL THEN RAISE EXCEPTION 'DESIGN_PRICE_UNDEFINED'; END IF;
v_price := v_price + v_product.customization_both_price;
ELSE
IF v_product.customization_price IS NULL THEN RAISE EXCEPTION 'DESIGN_PRICE_UNDEFINED'; END IF;
v_price := v_price + v_product.customization_price;
END IF;
ELSE
IF v_product.workshop_only THEN RAISE EXCEPTION 'DESIGN_REQUIRED'; END IF;
END IF;
UPDATE public.product_variants SET stock=stock-v_qty WHERE id=(v_line->>'variantId')::uuid AND stock>=v_qty;
GET DIAGNOSTICS v_rows=ROW_COUNT; IF v_rows=0 THEN RAISE EXCEPTION 'OUT_OF_STOCK'; END IF;
v_line := v_line || jsonb_build_object('unitPrice',v_price,'title',v_product.title);
v_items := v_items || jsonb_build_array(v_line); v_total := v_total + round(v_price*100)*v_qty/100;
END LOOP;
IF v_total <> (p_order->>'total_amount')::numeric THEN RAISE EXCEPTION 'PRICE_CHANGED'; END IF;
INSERT INTO public.orders(id,user_id,customer_name,customer_phone,customer_email,shipping_address,payment_method,payment_reference,items,total_amount,currency,proof_path,identity_document,shipping_state,shipping_city,zoom_office) VALUES ((p_order->>'id')::uuid,(p_order->>'user_id')::uuid,p_order->>'customer_name',p_order->>'customer_phone',p_order->>'customer_email',p_order->>'shipping_address',p_order->>'payment_method',p_order->>'payment_reference',v_items,v_total,p_order->>'currency',p_order->>'proof_path',coalesce(p_order->>'identity_document',''),coalesce(p_order->>'shipping_state',''),coalesce(p_order->>'shipping_city',''),coalesce(p_order->>'zoom_office',''));
FOR v_line IN SELECT * FROM jsonb_array_elements(v_items) LOOP
IF nullif(v_line->>'designId','') IS NOT NULL THEN UPDATE public.customization_designs SET order_id=(p_order->>'id')::uuid WHERE id=(v_line->>'designId')::uuid AND order_id IS NULL; GET DIAGNOSTICS v_rows=ROW_COUNT; IF v_rows=0 THEN RAISE EXCEPTION 'DESIGN_ALREADY_ORDERED'; END IF; END IF;
END LOOP;
END; $function$;