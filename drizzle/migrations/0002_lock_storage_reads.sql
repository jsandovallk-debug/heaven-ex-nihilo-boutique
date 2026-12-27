DROP POLICY IF EXISTS "Anyone reads product photos" ON storage.objects;
DROP POLICY IF EXISTS "Signed-in read product photos, admins read proofs" ON storage.objects;

CREATE POLICY "Admins read product photos and proofs" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('product-images', 'payment-proofs')
    AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );