-- FUTA bus sandbox schema. Portable: H2 (PostgreSQL mode) and PostgreSQL 16.
-- Time columns hold UTC. String lists are comma-separated varchar.

create table app_user (
  id varchar(40) primary key,
  name varchar(120) not null,
  phone varchar(20) not null,
  email varchar(160),
  password_hash varchar(100) not null,
  role varchar(12) not null,
  tier varchar(10) not null default 'MEMBER',
  points int not null default 0,
  lifetime_points int not null default 0,
  avatar_url varchar(300),
  station_id varchar(60),
  is_active boolean not null default true,
  created_at timestamp not null,
  constraint uq_app_user_phone unique (phone)
);

create table auth_session (
  token varchar(64) primary key,
  user_id varchar(40) not null,
  expires_at timestamp not null
);
create index ix_auth_session_user on auth_session(user_id);

create table station (
  id varchar(60) primary key,
  name varchar(160) not null,
  kind varchar(12) not null,
  address varchar(240) not null,
  ward varchar(80),
  district varchar(80),
  city varchar(80) not null,
  latitude numeric(10,6) not null,
  longitude numeric(10,6) not null,
  phone varchar(30),
  is_active boolean not null default true,
  image_url varchar(240)
);
create index ix_station_city on station(city);

create table route (
  id varchar(60) primary key,
  origin_city varchar(80) not null,
  dest_city varchar(80) not null,
  distance_km numeric(8,1) not null,
  duration_minutes int not null,
  base_price int not null,
  supports_transfer boolean not null default false,
  is_active boolean not null default true,
  popular_rank int,
  rating_seed numeric(2,1) not null default 4.5,
  review_count_seed int not null default 0,
  image_url varchar(240),
  bus_types varchar(200) not null,
  schedule varchar(120) not null
);

create table route_stop (
  id varchar(80) primary key,
  route_id varchar(60) not null,
  station_id varchar(60) not null,
  kind varchar(10) not null,
  sort_order int not null,
  offset_minutes int not null default 0
);
create index ix_route_stop_route on route_stop(route_id);

create table bus_type (
  id varchar(60) primary key,
  name varchar(120) not null,
  seat_count int not null,
  deck_count int not null,
  amenities varchar(200),
  image_url varchar(240)
);

create table bus (
  id varchar(60) primary key,
  plate varchar(20) not null,
  bus_type_id varchar(60) not null,
  amenities varchar(200),
  is_active boolean not null default true,
  constraint uq_bus_plate unique (plate)
);

create table trip (
  id varchar(100) primary key,
  route_id varchar(60) not null,
  bus_id varchar(60) not null,
  is_reverse boolean not null default false,
  depart_at timestamp not null,
  arrive_at timestamp not null,
  price int not null,
  status varchar(12) not null,
  driver_user_id varchar(40),
  seats_total int not null,
  progress_percent int not null default 0,
  pos_lat numeric(10,6),
  pos_lng numeric(10,6),
  pos_at timestamp,
  pos_source varchar(10),
  departed_at timestamp,
  arrived_at timestamp,
  created_at timestamp not null
);
create index ix_trip_depart on trip(depart_at);
create index ix_trip_route_depart on trip(route_id, depart_at);
create index ix_trip_driver on trip(driver_user_id);

-- One row per physical seat per trip. The conditional UPDATE on this row is the
-- concurrency guarantee for holds: only one writer can flip AVAILABLE -> HELD.
create table seat (
  trip_id varchar(100) not null,
  code varchar(8) not null,
  deck int not null,
  seat_row int not null,
  seat_col int not null,
  status varchar(10) not null,
  price int not null,
  hold_token varchar(48),
  hold_expires_at timestamp,
  booking_id varchar(40),
  block_reason varchar(200),
  primary key (trip_id, code)
);
create index ix_seat_hold_token on seat(hold_token);
create index ix_seat_booking on seat(booking_id);
create index ix_seat_status on seat(status, hold_expires_at);

create table booking (
  id varchar(40) primary key,
  code varchar(20) not null,
  user_id varchar(40),
  trip_id varchar(100) not null,
  status varchar(20) not null,
  payment_status varchar(20) not null,
  payment_id varchar(40),
  subtotal int not null,
  transfer_fee int not null default 0,
  discount int not null default 0,
  points_discount int not null default 0,
  insurance int not null default 0,
  total int not null,
  points_used int not null default 0,
  promo_code varchar(40),
  pickup_station_id varchar(60),
  dropoff_station_id varchar(60),
  contact_name varchar(120),
  contact_phone varchar(20),
  contact_email varchar(160),
  transfer_address varchar(300),
  transfer_lat numeric(10,6),
  transfer_lng numeric(10,6),
  round_trip_code varchar(20),
  leg varchar(4) not null default 'OUT',
  refund_amount int,
  refund_rate numeric(3,2),
  change_fee int not null default 0,
  channel varchar(10) not null default 'ONLINE',
  created_at timestamp not null,
  expires_at timestamp,
  paid_at timestamp,
  cancelled_at timestamp,
  completed_at timestamp,
  constraint uq_booking_code unique (code)
);
create index ix_booking_user on booking(user_id, created_at);
create index ix_booking_trip on booking(trip_id);
create index ix_booking_status on booking(status, expires_at);
create index ix_booking_payment on booking(payment_id);

create table ticket (
  id varchar(40) primary key,
  booking_id varchar(40) not null,
  trip_id varchar(100) not null,
  seat_code varchar(8) not null,
  passenger_name varchar(120) not null,
  passenger_phone varchar(20),
  id_number varchar(30),
  qr_token varchar(64) not null,
  price int not null,
  checked_in_at timestamp,
  boarded_at timestamp,
  constraint uq_ticket_qr unique (qr_token)
);
create index ix_ticket_booking on ticket(booking_id);

create table payment (
  id varchar(40) primary key,
  booking_id varchar(40) not null,
  amount int not null,
  status varchar(20) not null,
  method varchar(20) not null default 'MOMO_SIM',
  created_at timestamp not null,
  expires_at timestamp,
  updated_at timestamp not null
);
create index ix_payment_booking on payment(booking_id);

create table promotion (
  code varchar(40) primary key,
  label varchar(120) not null,
  description varchar(400),
  kind varchar(10) not null,
  discount_value int not null,
  max_discount int,
  min_total int,
  starts_at timestamp,
  ends_at timestamp,
  max_uses int,
  used_count int not null default 0,
  first_order_only boolean not null default false,
  dest_city varchar(80),
  bus_types varchar(200),
  round_trip_only boolean not null default false,
  min_tier varchar(10),
  time_from varchar(5),
  time_to varchar(5),
  image_url varchar(240),
  is_active boolean not null default true
);

create table user_voucher (
  user_id varchar(40) not null,
  promo_code varchar(40) not null,
  primary key (user_id, promo_code)
);

create table loyalty_txn (
  id varchar(40) primary key,
  user_id varchar(40) not null,
  amount int not null,
  reason varchar(200) not null,
  booking_code varchar(20),
  created_at timestamp not null
);
create index ix_loyalty_user on loyalty_txn(user_id, created_at);

create table notification (
  id varchar(40) primary key,
  user_id varchar(40) not null,
  kind varchar(30) not null,
  title varchar(200) not null,
  body varchar(500) not null,
  booking_code varchar(20),
  dedupe_key varchar(100),
  created_at timestamp not null,
  read_at timestamp
);
create index ix_notification_user on notification(user_id, created_at);
create index ix_notification_dedupe on notification(dedupe_key);

create table review (
  id varchar(40) primary key,
  booking_id varchar(40),
  route_id varchar(60) not null,
  user_id varchar(40),
  author_name varchar(120),
  rating int not null,
  review_text varchar(1000),
  tags varchar(300),
  created_at timestamp not null
);
create index ix_review_route on review(route_id);

create table saved_passenger (
  id varchar(40) primary key,
  user_id varchar(40) not null,
  name varchar(120) not null,
  phone varchar(20),
  id_number varchar(30),
  created_at timestamp not null
);
create index ix_saved_passenger_user on saved_passenger(user_id);

create table recent_search (
  id varchar(40) primary key,
  user_id varchar(40) not null,
  origin varchar(80) not null,
  dest varchar(80) not null,
  travel_date varchar(10) not null,
  passengers int,
  searched_at timestamp not null
);
create index ix_recent_search_user on recent_search(user_id, searched_at);

create table recent_address (
  id varchar(40) primary key,
  user_id varchar(40) not null,
  address varchar(300) not null,
  latitude numeric(10,6),
  longitude numeric(10,6),
  used_at timestamp not null
);
create index ix_recent_address_user on recent_address(user_id, used_at);

-- OSRM result per route, fetched once and cached here.
create table route_geometry (
  route_id varchar(60) primary key,
  distance_km numeric(8,1) not null,
  duration_seconds int not null,
  points varchar(200000) not null,
  source varchar(12) not null,
  fetched_at timestamp not null
);

create table webhook_endpoint (
  id varchar(40) primary key,
  url varchar(500) not null,
  events varchar(300),
  is_active boolean not null default true,
  created_at timestamp not null
);

create table webhook_delivery (
  id varchar(40) primary key,
  endpoint_id varchar(40) not null,
  url varchar(500) not null,
  event varchar(40) not null,
  payload varchar(8000) not null,
  status varchar(10) not null,
  http_status int,
  attempts int not null default 0,
  next_attempt_at timestamp,
  last_error varchar(500),
  created_at timestamp not null,
  delivered_at timestamp
);
create index ix_webhook_delivery_due on webhook_delivery(status, next_attempt_at);

create table setting (
  setting_key varchar(60) primary key,
  setting_value varchar(500) not null
);
