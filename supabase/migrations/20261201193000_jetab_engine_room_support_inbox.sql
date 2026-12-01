-- JETAB Engine Room: cross-school RESA support and complaints inbox.
-- Additive policy expansion only. Existing school-level reporter/admin access is preserved.
-- The verified JETAB owner receives cross-school review and resolution access.

drop policy if exists resa_support_ticket_read on public.resa_support_tickets;
create policy resa_support_ticket_read
  on public.resa_support_tickets
  for select
  to authenticated
  using (
    reporter_user_id = (select auth.uid())
    or public.is_nexus_owner()
    or exists (
      select 1 from public.school_memberships sm
      where sm.school_id = resa_support_tickets.school_id
        and sm.user_id = (select auth.uid())
        and sm.status = 'active'
        and sm.role = 'admin'
    )
  );

drop policy if exists resa_support_ticket_admin_update on public.resa_support_tickets;
create policy resa_support_ticket_admin_update
  on public.resa_support_tickets
  for update
  to authenticated
  using (
    public.is_nexus_owner()
    or exists (
      select 1 from public.school_memberships sm
      where sm.school_id = resa_support_tickets.school_id
        and sm.user_id = (select auth.uid())
        and sm.status = 'active'
        and sm.role = 'admin'
    )
  )
  with check (
    (
      public.is_nexus_owner()
      or exists (
        select 1 from public.school_memberships sm
        where sm.school_id = resa_support_tickets.school_id
          and sm.user_id = (select auth.uid())
          and sm.status = 'active'
          and sm.role = 'admin'
      )
    )
    and (
      assigned_to is null
      or exists (
        select 1 from public.school_memberships assignee
        where assignee.school_id = resa_support_tickets.school_id
          and assignee.user_id = resa_support_tickets.assigned_to
          and assignee.status = 'active'
          and assignee.role in ('admin','teacher')
      )
    )
  );

drop policy if exists resa_support_reply_read on public.resa_support_ticket_replies;
create policy resa_support_reply_read
  on public.resa_support_ticket_replies
  for select
  to authenticated
  using (
    exists (
      select 1 from public.resa_support_tickets t
      where t.id = resa_support_ticket_replies.ticket_id
        and t.school_id = resa_support_ticket_replies.school_id
        and (
          t.reporter_user_id = (select auth.uid())
          or public.is_nexus_owner()
          or exists (
            select 1 from public.school_memberships sm
            where sm.school_id = t.school_id
              and sm.user_id = (select auth.uid())
              and sm.status = 'active'
              and sm.role = 'admin'
          )
        )
    )
    and (
      not is_internal
      or public.is_nexus_owner()
      or exists (
        select 1 from public.school_memberships sm
        where sm.school_id = resa_support_ticket_replies.school_id
          and sm.user_id = (select auth.uid())
          and sm.status = 'active'
          and sm.role = 'admin'
      )
    )
  );

drop policy if exists resa_support_reply_create on public.resa_support_ticket_replies;
create policy resa_support_reply_create
  on public.resa_support_ticket_replies
  for insert
  to authenticated
  with check (
    author_user_id = (select auth.uid())
    and (
      (
        is_internal = false
        and exists (
          select 1 from public.resa_support_tickets t
          where t.id = resa_support_ticket_replies.ticket_id
            and t.school_id = resa_support_ticket_replies.school_id
            and (
              t.reporter_user_id = (select auth.uid())
              or exists (
                select 1 from public.school_memberships sm
                where sm.school_id = t.school_id
                  and sm.user_id = (select auth.uid())
                  and sm.status = 'active'
                  and sm.role = 'admin'
              )
            )
        )
      )
      or (
        public.is_nexus_owner()
        and exists (
          select 1 from public.resa_support_tickets t
          where t.id = resa_support_ticket_replies.ticket_id
            and t.school_id = resa_support_ticket_replies.school_id
        )
      )
    )
  );

comment on policy resa_support_ticket_read on public.resa_support_tickets is
  'Reporters, school administrators and the verified JETAB owner can read the appropriate RESA support tickets.';
comment on policy resa_support_ticket_admin_update on public.resa_support_tickets is
  'School administrators retain their existing ticket-management access; the verified JETAB owner can manage tickets across schools, with assignees restricted to active school administrators and teachers.';
