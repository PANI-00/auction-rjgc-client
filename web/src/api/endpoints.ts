import { buildQuery, request } from './client';
import type {
  AuctionDetail,
  AuctionFilters,
  AuctionSummary,
  BidForm,
  BidHistoryEntry,
  BidReceipt,
  ListingInput,
  LoginInput,
  LoginResponse,
  PendingListing,
  RegisterInput,
  Resubmitted,
  ReviewDecision,
  ReviewInput,
  SellerListing,
  SessionInfo,
  Submitted,
  UploadResponse,
} from './types';

/** 覆盖任务书 §2.3 全部接口。每个接口一个函数，返回 types.ts 中声明的类型。 */
export const endpoints = {
  login: (input: LoginInput) => request<LoginResponse>('POST', '/login', input),
  register: (input: RegisterInput) => request<void>('POST', '/register', input),
  logout: () => request<void>('POST', '/logout'),
  session: () => request<SessionInfo>('GET', '/session'),

  listAuctions: (filters?: AuctionFilters) =>
    request<AuctionSummary[]>('GET', `/auctions${buildQuery(filters)}`),
  getAuction: (auctionId: number) => request<AuctionDetail>('GET', `/auctions/${auctionId}`),
  getBidHistory: (auctionId: number) =>
    request<BidHistoryEntry[]>('GET', `/auctions/${auctionId}/bids`),
  placeBid: (auctionId: number, form: BidForm) =>
    request<BidReceipt>('POST', `/auctions/${auctionId}/bids`, form),

  listSellerListings: (filters?: AuctionFilters) =>
    request<SellerListing[]>('GET', `/seller/listings${buildQuery(filters)}`),
  submitListing: (input: ListingInput) => request<Submitted>('POST', '/seller/listings', input),
  resubmitListing: (listingId: number, input: ListingInput) =>
    request<Resubmitted>('PUT', `/seller/listings/${listingId}`, input),

  listPendingReviews: (filters?: AuctionFilters) =>
    request<PendingListing[]>('GET', `/reviews/pending${buildQuery(filters)}`),
  reviewAuction: (auctionId: number, input: ReviewInput) =>
    request<ReviewDecision>('POST', `/reviews/${auctionId}`, input),
  unpublishAuction: (auctionId: number) =>
    request<ReviewDecision>('POST', `/reviews/${auctionId}/unpublish`),

  // 前端代理提供的上传接口（非后端）：请求 {data}，返回 {url}。
  uploadImage: (data: string) => request<UploadResponse>('POST', '/uploads', { data }),
};
