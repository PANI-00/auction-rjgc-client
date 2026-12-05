// 视觉验收用的本地静态服务 + 假数据 API。仅用于截图/设计审阅，不进入生产构建。
// 用法：npm run build && node tools/visual/serve.mjs [port]
// 角色切换：访问 /__as/BIDDER | /__as/SELLER | /__as/REVIEWER 写入 cookie 后跳回首页。
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = fileURLToPath(new URL('.', import.meta.url));
const dist = normalize(join(here, '..', '..', 'dist'));
const imgDir = normalize(join(here, '..', '..', 'public', 'assets', 'img'));
const port = Number(process.argv[2] ?? 5199);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
};

const USERS = {
  BIDDER: { userId: 1, username: 'buyer_a', role: 'BIDDER' },
  SELLER: { userId: 3, username: 'seller_demo', role: 'SELLER' },
  REVIEWER: { userId: 4, username: 'reviewer_demo', role: 'REVIEWER' },
};

// 固定相对“现在”的时间，保证截图时各阶段都成立。
const now = Date.now();
const iso = (ms) => {
  const d = new Date(ms + 8 * 3600e3);
  return d.toISOString().slice(0, 19) + '+08:00';
};
const H = 3600e3;

const AUCTIONS = [
  {
    auctionId: 1, listingId: 1, title: '临江序 · 2 号楼 902 室', community: '临江序', address: '临江路 8 号 2 号楼 902',
    area: 143.2, layout: '四室两厅', imageUrl: '/uploads/lot-01.jpg', status: 'APPROVED', phase: 'UPCOMING',
    startAt: iso(now + 24 * H), endAt: iso(now + 26 * H), startPrice: 2400000, step: 20000, currentPrice: null,
    leader: null, minNextPrice: null, result: null, sellerName: 'seller_demo', bids: [],
  },
  {
    auctionId: 2, listingId: 2, title: '春和苑 · 12 号楼 301 室', community: '春和苑', address: '春和路 18 号 12 号楼 301',
    area: 89.5, layout: '三室两厅', imageUrl: '/uploads/lot-02.jpg', status: 'APPROVED', phase: 'OPEN',
    startAt: iso(now - 1 * H), endAt: iso(now + 2 * H), startPrice: 1100000, step: 10000, currentPrice: 1240000,
    leader: { userId: 2, displayName: 'buyer_b' }, minNextPrice: 1250000, result: null, sellerName: 'seller_demo',
    bids: [
      { bidId: 5, bidder: { userId: 2, displayName: 'buyer_b' }, amount: 1240000, acceptedAt: iso(now - 9 * 60e3) },
      { bidId: 4, bidder: { userId: 1, displayName: 'buyer_a' }, amount: 1230000, acceptedAt: iso(now - 20 * 60e3) },
      { bidId: 3, bidder: { userId: 2, displayName: 'buyer_b' }, amount: 1210000, acceptedAt: iso(now - 35 * 60e3) },
      { bidId: 2, bidder: { userId: 5, displayName: 'buyer_c' }, amount: 1150000, acceptedAt: iso(now - 70 * 60e3) },
      { bidId: 1, bidder: { userId: 5, displayName: 'buyer_c' }, amount: 1100000, acceptedAt: iso(now - 90 * 60e3) },
    ],
  },
  {
    auctionId: 3, listingId: 3, title: '云栖里 · 3 号楼 1802 室', community: '云栖里', address: '云栖街 9 号 3 栋 1802',
    area: 126, layout: '四室两厅', imageUrl: '/uploads/lot-03.jpg', status: 'APPROVED', phase: 'OPEN',
    startAt: iso(now - 1 * H), endAt: iso(now + 1 * H), startPrice: 1800000, step: 20000, currentPrice: 1980000,
    leader: { userId: 1, displayName: 'buyer_a' }, minNextPrice: 2000000, result: null, sellerName: 'seller_demo',
    bids: [
      { bidId: 9, bidder: { userId: 1, displayName: 'buyer_a' }, amount: 1980000, acceptedAt: iso(now - 4 * 60e3) },
      { bidId: 8, bidder: { userId: 2, displayName: 'buyer_b' }, amount: 1960000, acceptedAt: iso(now - 12 * 60e3) },
    ],
  },
  {
    auctionId: 4, listingId: 4, title: '观澜庭 · 8 号楼 1201 室', community: '观澜庭', address: '观澜街 21 号 8 栋 1201',
    area: 98.4, layout: '三室两厅', imageUrl: '/uploads/lot-05.jpg', status: 'UNSOLD', phase: 'UNSOLD',
    startAt: iso(now - 5 * H), endAt: iso(now - 3 * H), startPrice: 1320000, step: 10000, currentPrice: null,
    leader: null, minNextPrice: null, result: { outcome: 'UNSOLD', winner: null, finalPrice: null },
    sellerName: 'seller_demo', bids: [],
  },
  {
    auctionId: 5, listingId: 5, title: '江景苑 · 6 号楼 701 室', community: '江景苑', address: '江景路 3 号 6 号楼 701',
    area: 112.6, layout: '三室两厅', imageUrl: '/uploads/lot-04.jpg', status: 'SOLD', phase: 'SOLD',
    startAt: iso(now - 30 * H), endAt: iso(now - 26 * H), startPrice: 1000000, step: 10000, currentPrice: 1090000,
    leader: { userId: 1, displayName: 'buyer_a' }, minNextPrice: null,
    result: { outcome: 'SOLD', winner: { userId: 1, displayName: 'buyer_a' }, finalPrice: 1090000 },
    sellerName: 'seller_demo',
    bids: [{ bidId: 20, bidder: { userId: 1, displayName: 'buyer_a' }, amount: 1090000, acceptedAt: iso(now - 26 * H) }],
  },
  {
    auctionId: 6, listingId: 6, title: '望山府 · 2 号楼 1502 室', community: '望山府', address: '望山路 5 号 2 号楼 1502',
    area: 76.8, layout: '两室两厅', imageUrl: '/uploads/lot-06.jpg', status: 'APPROVED', phase: 'CLOSING',
    startAt: iso(now - 26 * H), endAt: iso(now - 5 * 60e3), startPrice: 900000, step: 10000, currentPrice: 1010000,
    leader: { userId: 2, displayName: 'buyer_b' }, minNextPrice: null, result: null, sellerName: 'seller_demo',
    bids: [{ bidId: 30, bidder: { userId: 2, displayName: 'buyer_b' }, amount: 1010000, acceptedAt: iso(now - 6 * 60e3) }],
  },
];

const summary = ({ bids, sellerName, address, minNextPrice, leader, result, ...s }) => ({
  ...s,
  currentPrice: s.currentPrice,
});

const detail = (a) => ({
  auctionId: a.auctionId, listingId: a.listingId, title: a.title, address: a.address, community: a.community,
  area: a.area, layout: a.layout, imageUrl: a.imageUrl, status: a.status, phase: a.phase,
  startAt: a.startAt, endAt: a.endAt, serverTime: iso(Date.now()), startPrice: a.startPrice, step: a.step,
  currentPrice: a.currentPrice, leader: a.leader,
  minNextPrice: a.phase === 'OPEN' ? (a.currentPrice ?? a.startPrice - a.step) + a.step : null,
  result: a.result, sellerName: a.sellerName,
});

const sellerListings = (role) =>
  AUCTIONS.filter((a) => role !== 'SELLER' || a.sellerName === 'seller_demo').map((a) => ({
    listingId: a.listingId, auctionId: a.auctionId, title: a.title, address: a.address, community: a.community,
    area: a.area, layout: a.layout, imageUrl: a.imageUrl, startPrice: a.startPrice, step: a.step,
    startAt: a.startAt, endAt: a.endAt, status: a.status, phase: a.phase,
    rejectReason: null, currentPrice: a.currentPrice, leader: a.leader, result: a.result,
  }));

const json = (res, code, body) => {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(body === undefined ? '' : JSON.stringify(body));
};

const readBody = (req) =>
  new Promise((resolve) => {
    let s = '';
    req.on('data', (c) => (s += c));
    req.on('end', () => resolve(s));
  });

const roleOf = (req) => {
  const m = /(?:^|;\s*)mockrole=(BIDDER|SELLER|REVIEWER)/.exec(req.headers.cookie ?? '');
  return m ? m[1] : null;
};

async function api(req, res, path) {
  const role = roleOf(req);
  const user = role ? USERS[role] : null;

  if (path === '/api/session') return user ? json(res, 200, user) : json(res, 401, { code: 'UNAUTHENTICATED', message: '未登录' });
  if (path === '/api/logout') return json(res, 200, {});
  if (path === '/api/login') return json(res, 200, USERS.BIDDER);
  if (path === '/api/auctions') return json(res, 200, AUCTIONS.map(summary));
  if (path === '/api/seller/listings') return json(res, 200, sellerListings(role));
  if (path === '/api/reviews/pending') return json(res, 200, []);
  if (path === '/api/uploads') return json(res, 200, { url: '/uploads/lot-01.jpg' });

  const m = /^\/api\/auctions\/(\d+)(\/bids)?$/.exec(path);
  if (m) {
    const a = AUCTIONS.find((x) => x.auctionId === Number(m[1]));
    if (!a) return json(res, 404, { code: 'AUCTION_NOT_FOUND', message: '场次不存在' });
    if (m[2]) {
      if (req.method === 'POST') return json(res, 409, { code: 'ENDED', message: '场次已结束' });
      return json(res, 200, a.bids);
    }
    return json(res, 200, detail(a));
  }

  return json(res, 404, { code: 'NOT_FOUND', message: '接口不存在' });
}

async function staticFile(res, urlPath) {
  let file = join(dist, decodeURIComponent(urlPath));
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = join(file, 'index.html');
  } catch {
    file = join(dist, 'index.html');
  }
  try {
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://localhost:${port}`);
    if (req.method === 'POST' || req.method === 'PUT') await readBody(req);

    const as = /^\/__as\/(BIDDER|SELLER|REVIEWER|NONE)$/.exec(url.pathname);
    if (as) {
      res.writeHead(302, {
        Location: '/',
        'Set-Cookie': `mockrole=${as[1] === 'NONE' ? '' : as[1]}; Path=/; Max-Age=${as[1] === 'NONE' ? 0 : 86400}`,
      });
      return res.end();
    }
    const th = /^\/__theme\/(a|b)$/.exec(url.pathname);
    if (th) {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(`<script>localStorage.setItem('lot.theme','${th[1]}');localStorage.setItem('lot.prefs',JSON.stringify({reduceMotion:'on'}));location.replace('/')</script>`);
    }
    if (url.pathname.startsWith('/uploads/')) {
      try {
        const data = await readFile(join(imgDir, normalize(url.pathname.slice('/uploads/'.length))));
        res.writeHead(200, { 'Content-Type': 'image/jpeg' });
        return res.end(data);
      } catch {
        res.writeHead(404);
        return res.end();
      }
    }
    if (url.pathname.startsWith('/api/')) return api(req, res, url.pathname);
    return staticFile(res, url.pathname);
  })
  .listen(port, () => console.log(`visual harness on http://localhost:${port}`));
