create table public.passkeys (
    id uuid default gen_random_uuid() primary key,
    user_id uuid not null references auth.users(id) on delete cascade,
    credential_id text not null unique,
    public_key text not null,
    webauthn_user_id text not null,
    counter bigint not null default 0,
    device_type text not null default 'singleDevice',
    backed_up boolean not null default false,
    transports text[] default '{}',
    friendly_name text,
    created_at timestamp with time zone default now() not null,
    last_used_at timestamp with time zone
);

alter table public.passkeys enable row level security;

create policy "Users can view their own passkeys"
    on public.passkeys for select
    to authenticated
    using (auth.uid() = user_id);

create policy "Users can delete their own passkeys"
    on public.passkeys for delete
    to authenticated
    using (auth.uid() = user_id);

create index passkeys_user_id_idx on public.passkeys(user_id);
create index passkeys_credential_id_idx on public.passkeys(credential_id);
