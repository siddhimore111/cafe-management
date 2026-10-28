CREATE TABLE cafe_users (
    id bigint identity not null,
    active bit,
    business_id bigint not null,
    created_at datetime2(6),
    password varchar(255) not null,
    role varchar(255) not null,
    username varchar(255) not null,
    primary key (id)
);

ALTER TABLE cafe_users ADD CONSTRAINT UK_users_username UNIQUE (username);
