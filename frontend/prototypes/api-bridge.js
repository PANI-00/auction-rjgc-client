/* Real backend bridge shared by both theme prototypes.
   Same-origin requests only: the Node server (8052) and the Electron shell
   both proxy /api/* to Spring Boot and persist uploaded images under /uploads. */
(function () {
  "use strict";

  class ApiError extends Error {
    constructor(status, body) {
      const details = body && typeof body === "object" ? body : {};
      super(details.message || "请求失败，请稍后重试");
      this.name = "ApiError";
      this.status = status;
      this.code = details.code || "REQUEST_FAILED";
      this.details = details;
    }
  }

  async function request(path, options) {
    const opts = options || {};
    const init = {
      method: opts.method || "GET",
      credentials: "same-origin",
      headers: { Accept: "application/json" },
      cache: "no-store",
    };
    if (opts.body !== undefined) {
      init.headers["Content-Type"] = "application/json; charset=utf-8";
      init.body = JSON.stringify(opts.body);
    }
    let response;
    try {
      response = await fetch(path, init);
    } catch {
      throw new ApiError(0, { code: "NETWORK_ERROR", message: "无法连接后端服务，请确认后端已启动" });
    }
    if (response.status === 204) return null;
    const text = await response.text();
    let data = null;
    if (text) {
      try { data = JSON.parse(text); } catch { data = null; }
    }
    if (!response.ok) throw new ApiError(response.status, data);
    return data;
  }

  const IMAGE_KEY = "auction:api:images";
  const BID_KEY = "auction:api:bids";

  function readStore(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch { return fallback; }
  }

  function writeStore(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  }

  const bridge = {
    ApiError,
    request,

    async session() {
      try {
        return await request("/api/session");
      } catch (error) {
        if (error instanceof ApiError && error.status === 401) return null;
        throw error;
      }
    },

    async login(username, password) {
      return request("/api/login", { method: "POST", body: { username, password } });
    },

    async register(username, password, role) {
      return request("/api/register", { method: "POST", body: { username, password, role } });
    },

    async logout() {
      try { await request("/api/logout", { method: "POST" }); } catch {}
    },

    listAuctions() {
      return request("/api/auctions");
    },

    detail(auctionId) {
      return request("/api/auctions/" + encodeURIComponent(auctionId));
    },

    bids(auctionId) {
      return request("/api/auctions/" + encodeURIComponent(auctionId) + "/bids");
    },

    placeBid(auctionId, amount) {
      return request("/api/auctions/" + encodeURIComponent(auctionId) + "/bids", {
        method: "POST",
        body: { amount: Number(amount) },
      });
    },

    myListings() {
      return request("/api/seller/listings");
    },

    pendingReviews() {
      return request("/api/reviews/pending");
    },

    submitListing(payload) {
      return request("/api/seller/listings", { method: "POST", body: payload });
    },

    resubmitListing(listingId, payload) {
      return request("/api/seller/listings/" + encodeURIComponent(listingId), { method: "PUT", body: payload });
    },

    decide(auctionId, decision, reason) {
      const body = { decision };
      if (reason) body.reason = reason;
      return request("/api/reviews/" + encodeURIComponent(auctionId), { method: "POST", body });
    },

    unpublish(auctionId) {
      return request("/api/reviews/" + encodeURIComponent(auctionId) + "/unpublish", { method: "POST" });
    },

    toOffset(value) {
      const raw = String(value || "").trim();
      if (!raw) return raw;
      if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(raw)) return raw;
      return raw + (raw.length === 16 ? ":00+08:00" : "+08:00");
    },

    toPath(value) {
      try {
        const url = new URL(value, location.href);
        if (url.origin === location.origin) return url.pathname;
        if (url.pathname.startsWith("/assets/") || url.pathname.startsWith("/uploads/")) return url.pathname;
        return value;
      } catch { return value; }
    },

    imageFor(auctionId, imageUrl) {
      if (imageUrl) return imageUrl;
      const names = ["lot-04", "lot-05", "lot-02", "lot-06", "lot-01", "lot-03"];
      const index = Math.abs(Number(auctionId) || 0) % names.length;
      return "assets/img/" + names[index] + ".jpg";
    },

    imagesFor(auctionId, cover) {
      const all = readStore(IMAGE_KEY, {});
      const list = all[String(auctionId)];
      if (Array.isArray(list) && list.length) return list.slice(0, 6);
      return cover ? [cover] : [];
    },

    rememberImages(auctionId, urls) {
      if (!auctionId || !Array.isArray(urls) || !urls.length) return;
      const all = readStore(IMAGE_KEY, {});
      all[String(auctionId)] = urls.slice(0, 6);
      writeStore(IMAGE_KEY, all);
    },

    bidCount(auctionId, fallback) {
      const all = readStore(BID_KEY, {});
      const value = all[String(auctionId)];
      return Number.isFinite(value) ? value : (fallback || 0);
    },

    rememberBidCount(auctionId, count) {
      if (!auctionId || !Number.isFinite(Number(count))) return;
      const all = readStore(BID_KEY, {});
      all[String(auctionId)] = Number(count);
      writeStore(BID_KEY, all);
    },

    async upload(dataUrl) {
      if (!/^data:image\//i.test(String(dataUrl || ""))) return dataUrl;
      const result = await request("/api/uploads", { method: "POST", body: { data: dataUrl } });
      return result && result.url ? result.url : dataUrl;
    },
  };

  window.AuctionAPI = bridge;
})();
