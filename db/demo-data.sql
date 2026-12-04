-- Local demo data for the connected frontend.
-- Run after schema.sql and demo-user.sql. Replaces previous demo listings.
USE property_auction;

DELETE FROM bid;
DELETE FROM auction;
DELETE FROM property;

INSERT INTO property (id, seller_id, title, address, community, area, layout, image_url) VALUES
    (101, 2, '春和苑 · 12 号楼 301 室', '春和路 18 号 十二栋 一单元 301', '春和苑', 89.5, '三室两厅', '/assets/img/lot-04.jpg'),
    (102, 2, '云栖里 · 3 号楼 1802 室', '云栖街 9 号 三栋 1802', '云栖里', 126.0, '四室两厅', '/assets/img/lot-05.jpg'),
    (103, 2, '临江序 · 2 号楼 902 室', '滨江大道 66 号 二栋 902', '临江序', 143.2, '四室两厅', '/assets/img/lot-02.jpg'),
    (104, 2, '青芜小筑 · 6 号楼 502 室', '青芜路 5 号 六栋 502', '青芜小筑', 72.8, '两室一厅', '/assets/img/lot-03.jpg'),
    (105, 2, '观澜庭 · 8 号楼 1201 室', '观澜街 21 号 八栋 1201', '观澜庭', 98.4, '三室两厅', '/assets/img/lot-06.jpg'),
    (106, 2, '松间里 · 1 号楼 404 室', '松间路 3 号 一栋 404', '松间里', 84.0, '两室两厅', '/assets/img/lot-01.jpg'),
    (107, 2, '春和苑 · 14 号楼 602 室', '春和路 18 号 十四栋 602', '春和苑', 110.6, '三室两厅', '/assets/img/lot-05.jpg'),
    (108, 2, '云栖里 · 5 号楼 1501 室', '云栖街 9 号 五栋 1501', '云栖里', 132.0, '四室两厅', '/assets/img/lot-04.jpg'),
    (109, 2, '松间里 · 2 号楼 701 室', '松间路 3 号 二栋 701', '松间里', 91.0, '三室两厅', '/assets/img/lot-01.jpg');

INSERT INTO auction (id, property_id, start_price, step, start_at, end_at, status, reject_reason, current_price, leader_id) VALUES
    (101, 101, 1000000, 10000, DATE_SUB(NOW(6), INTERVAL 2 HOUR), DATE_ADD(NOW(6), INTERVAL 3 HOUR), 'APPROVED', NULL, 1240000, 4),
    (102, 102, 1860000, 20000, DATE_SUB(NOW(6), INTERVAL 1 HOUR), DATE_ADD(NOW(6), INTERVAL 6 HOUR), 'APPROVED', NULL, 1980000, 1),
    (103, 103, 2400000, 50000, DATE_ADD(NOW(6), INTERVAL 1 DAY), DATE_ADD(NOW(6), INTERVAL 2 DAY), 'APPROVED', NULL, NULL, NULL),
    (104, 104, 760000, 5000, DATE_SUB(NOW(6), INTERVAL 2 DAY), DATE_SUB(NOW(6), INTERVAL 1 DAY), 'SOLD', NULL, 905000, 1),
    (105, 105, 1320000, 10000, DATE_SUB(NOW(6), INTERVAL 2 DAY), DATE_SUB(NOW(6), INTERVAL 1 DAY), 'UNSOLD', NULL, NULL, NULL),
    (106, 106, 980000, 10000, DATE_ADD(NOW(6), INTERVAL 2 DAY), DATE_ADD(NOW(6), INTERVAL 3 DAY), 'PENDING', NULL, NULL, NULL),
    (107, 107, 1400000, 20000, DATE_ADD(NOW(6), INTERVAL 2 DAY), DATE_ADD(NOW(6), INTERVAL 3 DAY), 'REJECTED', '请补充单元号与产权证编号', NULL, NULL),
    (108, 108, 2050000, 30000, DATE_ADD(NOW(6), INTERVAL 3 DAY), DATE_ADD(NOW(6), INTERVAL 4 DAY), 'WITHDRAWN', NULL, NULL, NULL),
    (109, 109, 1050000, 10000, DATE_ADD(NOW(6), INTERVAL 4 DAY), DATE_ADD(NOW(6), INTERVAL 5 DAY), 'PENDING', NULL, NULL, NULL);

INSERT INTO bid (auction_id, bidder_id, amount, accepted_at) VALUES
    (101, 4, 1200000, DATE_SUB(NOW(6), INTERVAL 40 MINUTE)),
    (101, 1, 1210000, DATE_SUB(NOW(6), INTERVAL 32 MINUTE)),
    (101, 4, 1220000, DATE_SUB(NOW(6), INTERVAL 24 MINUTE)),
    (101, 1, 1230000, DATE_SUB(NOW(6), INTERVAL 16 MINUTE)),
    (101, 4, 1240000, DATE_SUB(NOW(6), INTERVAL 8 MINUTE)),
    (102, 1, 1900000, DATE_SUB(NOW(6), INTERVAL 50 MINUTE)),
    (102, 4, 1920000, DATE_SUB(NOW(6), INTERVAL 44 MINUTE)),
    (102, 1, 1940000, DATE_SUB(NOW(6), INTERVAL 30 MINUTE)),
    (102, 4, 1960000, DATE_SUB(NOW(6), INTERVAL 18 MINUTE)),
    (102, 1, 1980000, DATE_SUB(NOW(6), INTERVAL 9 MINUTE)),
    (104, 4, 800000, DATE_SUB(NOW(6), INTERVAL 30 HOUR)),
    (104, 1, 850000, DATE_SUB(NOW(6), INTERVAL 28 HOUR)),
    (104, 4, 880000, DATE_SUB(NOW(6), INTERVAL 26 HOUR)),
    (104, 1, 905000, DATE_SUB(NOW(6), INTERVAL 25 HOUR));
