-- shoot ur shot · song uploads (Phase 5)
-- Paste into Supabase → SQL Editor → Run. Safe to re-run.
-- Private bucket, 1 MB max, audio only. No storage policies: only the server (service role)
-- can upload (via signed upload URLs) or read (via short-lived signed URLs).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'songs', 'songs', false, 1048576,
  array['audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/wav','audio/x-wav','audio/ogg','audio/webm']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
