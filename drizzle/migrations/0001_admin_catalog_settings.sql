-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read their own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = (select auth.uid()));

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  select exists (
    select 1 from public.user_roles where user_id = _user_id and role = _role
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Authorized admin emails
CREATE TABLE public.admin_emails (
  email text PRIMARY KEY CHECK (email = lower(email)),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.admin_emails TO authenticated;
GRANT ALL ON public.admin_emails TO service_role;
ALTER TABLE public.admin_emails ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read admin emails" ON public.admin_emails
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add admin emails" ON public.admin_emails
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.admin_emails (email) VALUES ('jesussandovallk@gmail.com');

-- Grants the admin role to the signed-in user when their verified email is authorized.
CREATE OR REPLACE FUNCTION public.claim_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;
  IF public.has_role(v_uid, 'admin') THEN
    RETURN true;
  END IF;
  SELECT lower(u.email) INTO v_email
  FROM auth.users u
  WHERE u.id = v_uid AND u.email_confirmed_at IS NOT NULL;
  IF v_email IS NULL OR NOT EXISTS (SELECT 1 FROM public.admin_emails a WHERE a.email = v_email) THEN
    RETURN false;
  END IF;
  INSERT INTO public.user_roles (user_id, role) VALUES (v_uid, 'admin')
  ON CONFLICT (user_id, role) DO NOTHING;
  RETURN true;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.claim_admin() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_admin() TO authenticated;

CREATE OR REPLACE FUNCTION public.remove_admin(p_email text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_email text := lower(trim(p_email));
BEGIN
  IF v_uid IS NULL OR NOT public.has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'NOT_ADMIN';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_uid AND lower(u.email) = v_email) THEN
    RAISE EXCEPTION 'CANNOT_REMOVE_SELF';
  END IF;
  DELETE FROM public.user_roles r
  WHERE r.role = 'admin'
    AND r.user_id IN (SELECT u.id FROM auth.users u WHERE lower(u.email) = v_email);
  DELETE FROM public.admin_emails a WHERE a.email = v_email;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.remove_admin(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.remove_admin(text) TO authenticated;

-- Catalog
CREATE TABLE public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  handle text NOT NULL UNIQUE,
  title text NOT NULL,
  description text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT '',
  price numeric(12,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  is_published boolean NOT NULL DEFAULT true,
  position integer NOT NULL DEFAULT 0
);
CREATE TABLE public.product_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size text NOT NULL,
  stock integer NOT NULL DEFAULT 0 CHECK (stock >= 0),
  position integer NOT NULL DEFAULT 0,
  UNIQUE (product_id, size)
);
CREATE TABLE public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  path text NOT NULL,
  alt text NOT NULL DEFAULT '',
  position integer NOT NULL DEFAULT 0
);
CREATE INDEX product_images_product_id_idx ON public.product_images (product_id, position);
CREATE INDEX products_position_idx ON public.products (position, created_at);

GRANT SELECT ON public.products, public.product_variants, public.product_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.products, public.product_variants, public.product_images TO authenticated;
GRANT ALL ON public.products, public.product_variants, public.product_images TO service_role;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Visitors read published products" ON public.products
  FOR SELECT TO anon USING (is_published);
CREATE POLICY "Signed-in read published products, admins all" ON public.products
  FOR SELECT TO authenticated USING (is_published OR (select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins add products" ON public.products
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit products" ON public.products
  FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete products" ON public.products
  FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Anyone reads sizes" ON public.product_variants
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add sizes" ON public.product_variants
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit sizes" ON public.product_variants
  FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete sizes" ON public.product_variants
  FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Anyone reads product images" ON public.product_images
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins add product images" ON public.product_images
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins edit product images" ON public.product_images
  FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));
CREATE POLICY "Admins delete product images" ON public.product_images
  FOR DELETE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

-- Store settings (single row)
CREATE TABLE public.store_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  brand_name text NOT NULL,
  brand_tagline text NOT NULL DEFAULT '',
  home_eyebrow text NOT NULL DEFAULT '',
  home_quote text NOT NULL DEFAULT '',
  bs_rate numeric(14,4) CHECK (bs_rate IS NULL OR bs_rate > 0),
  payment_methods jsonb NOT NULL DEFAULT '[]'::jsonb
);
GRANT SELECT ON public.store_settings TO anon;
GRANT SELECT, UPDATE ON public.store_settings TO authenticated;
GRANT ALL ON public.store_settings TO service_role;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads store settings" ON public.store_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins edit store settings" ON public.store_settings
  FOR UPDATE TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin')));

INSERT INTO public.store_settings (id, brand_name, brand_tagline, home_eyebrow, home_quote, payment_methods) VALUES (
  true,
  'Heaven Ex Nihilo',
  'Prendas esenciales, creadas desde la nada.',
  'Nueva colección',
  'Menos ruido, mejores prendas. Líneas limpias, materiales nobles y colores que acompañan todos los días.',
  '[
    {"id":"pago_movil","label":"Pago Móvil","enabled":true,"details":[{"label":"Banco","value":"(banco por definir)"},{"label":"Teléfono","value":"0000-0000000"},{"label":"Cédula / RIF","value":"V-00000000"}]},
    {"id":"zelle","label":"Zelle","enabled":true,"details":[{"label":"Correo","value":"correo@ejemplo.com"},{"label":"Titular","value":"(titular por definir)"}]},
    {"id":"transferencia","label":"Transferencia bancaria","enabled":true,"details":[{"label":"Banco","value":"(banco por definir)"},{"label":"Cuenta","value":"0000-0000-00-0000000000"},{"label":"Titular","value":"(titular por definir)"},{"label":"Cédula / RIF","value":"J-00000000-0"}]}
  ]'::jsonb
);

-- Orders: admins read; stock moves with orders
GRANT SELECT ON public.orders TO authenticated;
CREATE POLICY "Admins read orders" ON public.orders
  FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()), 'admin')));

CREATE OR REPLACE FUNCTION public.place_order(p_order jsonb)
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_line jsonb;
  v_rows integer;
BEGIN
  FOR v_line IN SELECT * FROM jsonb_array_elements(p_order->'items') LOOP
    UPDATE public.product_variants
      SET stock = stock - (v_line->>'quantity')::integer
      WHERE id = (v_line->>'variantId')::uuid
        AND stock >= (v_line->>'quantity')::integer;
    GET DIAGNOSTICS v_rows = ROW_COUNT;
    IF v_rows = 0 THEN
      RAISE EXCEPTION 'OUT_OF_STOCK';
    END IF;
  END LOOP;
  INSERT INTO public.orders (
    id, customer_name, customer_phone, customer_email, shipping_address,
    payment_method, payment_reference, items, total_amount, currency, proof_path
  ) VALUES (
    (p_order->>'id')::uuid, p_order->>'customer_name', p_order->>'customer_phone',
    p_order->>'customer_email', p_order->>'shipping_address', p_order->>'payment_method',
    p_order->>'payment_reference', p_order->'items', (p_order->>'total_amount')::numeric,
    p_order->>'currency', p_order->>'proof_path'
  );
END;
$$;
REVOKE EXECUTE ON FUNCTION public.place_order(jsonb) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_order(jsonb) TO service_role;

CREATE OR REPLACE FUNCTION public.set_order_status(p_order_id uuid, p_status text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
      SET stock = v.stock + (l->>'quantity')::integer
      FROM jsonb_array_elements(v_items) AS l
      WHERE (l->>'variantId') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        AND v.id = (l->>'variantId')::uuid;
  END IF;
  UPDATE public.orders SET status = p_status WHERE id = p_order_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.set_order_status(uuid, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.set_order_status(uuid, text) TO authenticated;

-- Storage access
CREATE POLICY "Anyone reads product photos" ON storage.objects
  FOR SELECT TO anon USING (bucket_id = 'product-images');
CREATE POLICY "Signed-in read product photos, admins read proofs" ON storage.objects
  FOR SELECT TO authenticated USING (
    bucket_id = 'product-images'
    OR (bucket_id = 'payment-proofs' AND (select public.has_role((select auth.uid()), 'admin')))
  );
CREATE POLICY "Admins upload product photos" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'))
  );
CREATE POLICY "Admins delete product photos" ON storage.objects
  FOR DELETE TO authenticated USING (
    bucket_id = 'product-images' AND (select public.has_role((select auth.uid()), 'admin'))
  );

-- Starting catalog
INSERT INTO public.products (id, handle, title, description, category, price, position) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'camiseta-esencial', 'Camiseta Esencial', 'Camiseta de algodón grueso con corte ligeramente amplio. Una base limpia para todos los días.', 'Camisetas', 35, 1),
  ('a0000000-0000-4000-8000-000000000002', 'camisa-de-lino', 'Camisa de Lino', 'Camisa de lino lavado, fresca y de caída suelta. Pensada para llevar abierta o cerrada.', 'Camisas', 68, 2),
  ('a0000000-0000-4000-8000-000000000003', 'sueter-merino', 'Suéter Merino', 'Suéter de lana merino en punto grueso, cálido y suave al tacto, en tono arena.', 'Punto', 95, 3),
  ('a0000000-0000-4000-8000-000000000004', 'pantalon-sastre', 'Pantalón Sastre', 'Pantalón de pierna ancha con pinza marcada y tiro alto, en gris carbón.', 'Pantalones', 85, 4),
  ('a0000000-0000-4000-8000-000000000005', 'abrigo-de-lana', 'Abrigo de Lana', 'Abrigo largo de lana en tono camel, con solapa clásica y línea recta.', 'Abrigos', 220, 5),
  ('a0000000-0000-4000-8000-000000000006', 'bolso-tote', 'Bolso Tote', 'Bolso tote de lona gruesa en color crudo, con asas largas y espacio para todo el día.', 'Accesorios', 40, 6);

INSERT INTO public.product_variants (product_id, size, stock, position)
SELECT p.id, s.size, 10, s.position
FROM public.products p
CROSS JOIN (VALUES ('S', 0), ('M', 1), ('L', 2)) AS s(size, position)
WHERE p.handle <> 'bolso-tote';
INSERT INTO public.product_variants (product_id, size, stock, position) VALUES
  ('a0000000-0000-4000-8000-000000000006', 'Única', 10, 0);

INSERT INTO public.product_images (product_id, path, alt) VALUES
  ('a0000000-0000-4000-8000-000000000001', 'inicial/camiseta.jpg', 'Camiseta Esencial en color crudo'),
  ('a0000000-0000-4000-8000-000000000002', 'inicial/camisa.jpg', 'Camisa de Lino blanca'),
  ('a0000000-0000-4000-8000-000000000003', 'inicial/sueter.jpg', 'Suéter Merino color arena'),
  ('a0000000-0000-4000-8000-000000000004', 'inicial/pantalon.jpg', 'Pantalón Sastre gris carbón'),
  ('a0000000-0000-4000-8000-000000000005', 'inicial/abrigo.jpg', 'Abrigo de Lana color camel'),
  ('a0000000-0000-4000-8000-000000000006', 'inicial/bolso.jpg', 'Bolso Tote de lona cruda');