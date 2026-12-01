-- Shuttle transfer stations (kind TRANSFER) become selectable pickup/dropoff points on the HCM routes that support transfer.
insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes)
select r.id || '|st-sg-trung-chuyen-q1|P', r.id, 'st-sg-trung-chuyen-q1', 'PICKUP', 10, -45 from route r where r.supports_transfer = true and r.origin_city = 'TP. Hồ Chí Minh';
insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes)
select r.id || '|st-sg-trung-chuyen-q1|D', r.id, 'st-sg-trung-chuyen-q1', 'DROPOFF', 10, 30 from route r where r.supports_transfer = true and r.origin_city = 'TP. Hồ Chí Minh';
insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes)
select r.id || '|st-sg-tan-son-nhat|P', r.id, 'st-sg-tan-son-nhat', 'PICKUP', 11, -60 from route r where r.supports_transfer = true and r.origin_city = 'TP. Hồ Chí Minh';
insert into route_stop(id,route_id,station_id,kind,sort_order,offset_minutes)
select r.id || '|st-sg-tan-son-nhat|D', r.id, 'st-sg-tan-son-nhat', 'DROPOFF', 11, 45 from route r where r.supports_transfer = true and r.origin_city = 'TP. Hồ Chí Minh';