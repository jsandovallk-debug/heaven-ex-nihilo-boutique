CREATE OR REPLACE FUNCTION public.admin_customer_directory(p_search text DEFAULT '', p_filter text DEFAULT 'todos', p_offset integer DEFAULT 0, p_limit integer DEFAULT 25)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public
AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin'::public.app_role) THEN RAISE EXCEPTION 'ADMIN_REQUIRED' USING ERRCODE = '42501'; END IF;
 RETURN (
 WITH customers AS (
 SELECT u.id, coalesce(u.email,'') AS email, u.created_at AS registered_at,
 coalesce(nullif(p.full_name,''),nullif(u.raw_user_meta_data->>'full_name',''),nullif(u.raw_user_meta_data->>'name',''),'') AS full_name,
 coalesce(p.phone,'') AS phone, coalesce(p.identity_document,'') AS identity_document,
 coalesce(p.shipping_address,'') AS shipping_address, coalesce(p.shipping_city,'') AS shipping_city, coalesce(p.shipping_state,'') AS shipping_state, coalesce(p.zoom_office,'') AS zoom_office,
 coalesce(o.order_count,0) AS order_count, coalesce(o.active_orders,0) AS active_orders, coalesce(o.pending_orders,0) AS pending_orders,
 coalesce(o.purchase_count,0) AS purchase_count, coalesce(o.purchased_totals,'{}'::jsonb) AS purchased_totals, o.last_order_at,
 (SELECT count(*) FROM public.customization_designs d WHERE d.user_id=u.id) AS design_count
 FROM auth.users u LEFT JOIN public.profiles p ON p.id=u.id
 LEFT JOIN LATERAL (
 SELECT count(*) AS order_count, count(*) FILTER (WHERE status IN ('pendiente','verificado')) AS active_orders,
 count(*) FILTER (WHERE status='pendiente') AS pending_orders,
 count(*) FILTER (WHERE status IN ('verificado','enviado')) AS purchase_count, max(created_at) AS last_order_at,
 (SELECT jsonb_object_agg(t.currency,t.amount) FROM (SELECT currency,sum(total_amount) AS amount FROM public.orders WHERE user_id=u.id AND status IN ('verificado','enviado') GROUP BY currency) t) AS purchased_totals
 FROM public.orders WHERE user_id=u.id
 ) o ON true WHERE u.deleted_at IS NULL AND NOT coalesce(u.is_anonymous,false)
 ), filtered AS (
 SELECT * FROM customers c WHERE (coalesce(p_search,'')='' OR strpos(lower(concat_ws(' ',c.full_name,c.email,c.phone,c.shipping_city,c.shipping_state)),lower(left(p_search,200)))>0)
 AND CASE p_filter WHEN 'con-pedidos' THEN c.order_count>0 WHEN 'sin-pedidos' THEN c.order_count=0 WHEN 'activos' THEN c.active_orders>0 WHEN 'pendientes' THEN c.pending_orders>0 ELSE true END
 ), page AS (SELECT * FROM filtered ORDER BY registered_at DESC,id LIMIT greatest(1,least(coalesce(p_limit,25),100)) OFFSET greatest(0,coalesce(p_offset,0)))
 SELECT jsonb_build_object('rows',coalesce((SELECT jsonb_agg(to_jsonb(page) ORDER BY registered_at DESC,id) FROM page),'[]'::jsonb),'total',(SELECT count(*) FROM filtered),'summary',jsonb_build_object('registered',(SELECT count(*) FROM customers),'with_orders',(SELECT count(*) FROM customers WHERE order_count>0),'active',(SELECT count(*) FROM customers WHERE active_orders>0),'pending',(SELECT count(*) FROM customers WHERE pending_orders>0)))
 );
END; $$;
REVOKE ALL ON FUNCTION public.admin_customer_directory(text,text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_customer_directory(text,text,integer,integer) TO authenticated;