# Project architecture

- Keep article deletion visibility and client guards in `src/lib/articlePermissions.ts`, with database RLS enforcing the same ownership rules; this prevents the CMS and server permissions from drifting.