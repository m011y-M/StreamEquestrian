create policy "Moderators read open reports"
on public.reports for select to authenticated
using (
  public.has_role('moderator')
);

create policy "Moderators update reports"
on public.reports for update to authenticated
using (public.has_role('moderator'))
with check (public.has_role('moderator'));

create policy "Moderators read all media"
on public.media_items for select to authenticated
using (public.has_role('moderator'));

create policy "Moderators read all posts"
on public.community_posts for select to authenticated
using (public.has_role('moderator'));

create policy "Moderators read all comments"
on public.comments for select to authenticated
using (public.has_role('moderator'));

