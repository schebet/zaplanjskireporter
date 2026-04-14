
-- Fix article-images storage policies: restrict upload and delete to editors/admins

DROP POLICY IF EXISTS "Authenticated users can upload article images" ON storage.objects;
CREATE POLICY "Editors can upload article images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'article-images'
  AND (
    public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  )
);

DROP POLICY IF EXISTS "Authenticated users can delete article images" ON storage.objects;
CREATE POLICY "Editors can delete article images"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'article-images'
  AND (
    public.has_role(auth.uid(), 'editor')
    OR public.has_role(auth.uid(), 'admin')
  )
);
