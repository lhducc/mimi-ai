-- Keep historical trips and bookings. Restrict public discovery and future generation.
UPDATE route SET is_active = false
WHERE id NOT IN ('rt-sg-dalat', 'rt-sg-cantho', 'rt-sg-nhatrang',
                 'rt-sg-danang', 'rt-sg-buonmathuot', 'rt-sg-quynhon',
                 'rt-sg-rachgia', 'rt-sg-camau', 'rt-sg-tayninh');
