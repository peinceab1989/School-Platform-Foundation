-- JETAB Engine Room: cross-school RESA support and complaints inbox.
-- Additive only. Existing ticket data and school-level permissions are preserved.
-- The verified JETAB owner receives a separate cross-school review path.

drop policy if exists "Nexus owner reads all RESA support tickets" on public.resa_support_tickets;
create policy "Nexus owner reads all RESA support tickets"
  on public.resa_support_tickets
  for select
  to authenticated
  using (public.is_nexus_owner());

drop policy if exists "Nexus owner updates RESA support tickets" on public.resa_support_tickets;
create policy "Nexus owner updates RESA support tickets"
  on public.resa_support_tickets
  for update
  to authenticated
  using (public.is_nexus_owner())
  with check (
    public.is_nexus_owner()
    and (
      assigned_to is null
      or exists (
        select 1 from public.school_memberships sm
        where sm.school_id = resa_support_tickets.school_id
          and sm.user_id = resa_support_tickets.assigned_to
          and sm.status = 'active'
          and sm.role in ('admin','teacher')
      )
    )
  );

drop policy if exists "Nexus owner reads all RESA support replies" on public.resa_support_ticket_replies;
create policy "Nexus owner reads all RESA support replies"
  on public.resa_support_ticket_replies
  for select
  to authenticated
  using (public.is_nexus_owner());

drop policy if exists "Nexus owner adds RESA support replies" on public.resa_support_ticket_replies;
create policy "Nexus owner adds RESA support replies"
  on public.resa_support_ticket_replies
  for insert
  to authenticated
  with check (
    author_user_id = (select auth.uid())
    and public.is_nexus_owner()
    and exists (
      select 1
      from public.resa_support_tickets t
      where t.id = resa_support_ticket_replies.ticket_id
        and t.school_id = resa_support_ticket_replies.school_id
    )
  );

comment on policy "Nexus owner reads all RESA support tickets" on public.resa_support_tickets is
  'Allows only the verified JETAB Engine Room owner to review RESA issue reports across schools.';
comment on policy "Nexus owner updates RESA support tickets" on public.resa_support_tickets is
  'Allows the verified JETAB Engine Room owner to assign, prioritise and resolve support tickets; existing column grants remain in force.';
