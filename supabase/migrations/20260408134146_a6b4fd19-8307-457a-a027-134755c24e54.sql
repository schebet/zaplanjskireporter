
-- Add is_profile_complete column
ALTER TABLE public.profiles ADD COLUMN is_profile_complete boolean NOT NULL DEFAULT false;

-- Mark existing users with roles as complete
UPDATE public.profiles SET is_profile_complete = true
WHERE user_id IN (SELECT user_id FROM public.user_roles);
