DROP POLICY IF EXISTS "Admins can delete articles" ON public.articles;

CREATE POLICY "Admins and editors can delete articles"
ON public.articles
FOR DELETE
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin'::public.app_role)
  OR (
    public.has_role(auth.uid(), 'editor'::public.app_role)
    AND author_id = auth.uid()
  )
);

GRANT DELETE ON public.articles TO authenticated;