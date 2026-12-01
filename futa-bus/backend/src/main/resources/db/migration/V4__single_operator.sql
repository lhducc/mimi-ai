-- Single operator: only op-futa (Phuong Trang). Remove the other two seeded by V2 and give every route and trip to FUTA.
delete from operator_review where operator_id <> 'op-futa';
delete from operator where id <> 'op-futa';
update route set operator_id = 'op-futa';
update trip set operator_id = 'op-futa';
update operator set is_featured = true where id = 'op-futa';
