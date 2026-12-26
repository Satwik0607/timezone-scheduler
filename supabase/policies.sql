alter table rooms enable row level security;
alter table participants enable row level security;
alter table availability_windows enable row level security;

create policy "rooms_select_public" on rooms for select using (true);
create policy "rooms_insert_public" on rooms for insert with check (true);

create policy "participants_select_public" on participants for select using (true);
create policy "participants_insert_public" on participants for insert with check (true);

create policy "availability_select_public" on availability_windows for select using (true);
create policy "availability_insert_public" on availability_windows for insert with check (true);
create policy "availability_delete_public" on availability_windows for delete using (true);