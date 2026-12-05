import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { endpoints } from './endpoints';
import { mapWithConcurrency } from '../lib/concurrency';
import { filterPurchasedDetails } from '../lib/trades';
import type {
  AuctionFilters,
  BidForm,
  ListingInput,
  LoginInput,
  RegisterInput,
  ReviewInput,
} from './types';

/** 统一 query key。 */
export const queryKeys = {
  session: ['session'] as const,
  auctions: (filters?: AuctionFilters) => ['auctions', filters ?? null] as const,
  auction: (auctionId: number) => ['auction', auctionId] as const,
  bidHistory: (auctionId: number) => ['auction', auctionId, 'bids'] as const,
  sellerListings: (filters?: AuctionFilters) => ['seller', 'listings', filters ?? null] as const,
  pendingReviews: (filters?: AuctionFilters) => ['reviews', 'pending', filters ?? null] as const,
  bought: (viewerId: number, auctionIds: readonly number[]) =>
    ['bought', viewerId, auctionIds] as const,
};

// —— 查询 hooks 骨架（阶段 2 页面接入时使用）——

export function useSession() {
  return useQuery({ queryKey: queryKeys.session, queryFn: endpoints.session, retry: false });
}

export function useAuctions(filters?: AuctionFilters) {
  return useQuery({ queryKey: queryKeys.auctions(filters), queryFn: () => endpoints.listAuctions(filters) });
}

export function useAuction(auctionId: number) {
  return useQuery({ queryKey: queryKeys.auction(auctionId), queryFn: () => endpoints.getAuction(auctionId) });
}

export function useBidHistory(auctionId: number) {
  return useQuery({
    queryKey: queryKeys.bidHistory(auctionId),
    queryFn: () => endpoints.getBidHistory(auctionId),
  });
}

export function useSellerListings(filters?: AuctionFilters) {
  return useQuery({
    queryKey: queryKeys.sellerListings(filters),
    queryFn: () => endpoints.listSellerListings(filters),
  });
}

export function usePendingReviews(filters?: AuctionFilters) {
  return useQuery({
    queryKey: queryKeys.pendingReviews(filters),
    queryFn: () => endpoints.listPendingReviews(filters),
  });
}

/**
 * “我买到的”：先取场次摘要，再以并发 4 拉详情（TanStack Query 缓存去重）。
 * 后端摘要没有 result，因此 winner 判定必须在详情上完成。
 */
export function useBoughtAuctions(viewerId: number, enabled = true) {
  const queryClient = useQueryClient();
  const auctionsQuery = useQuery({
    queryKey: queryKeys.auctions(),
    queryFn: () => endpoints.listAuctions(),
    enabled,
  });

  const soldIds = useMemo(
    () =>
      (auctionsQuery.data ?? [])
        .filter((auction) => auction.phase === 'SOLD')
        .map((auction) => auction.auctionId),
    [auctionsQuery.data],
  );

  const detailsQuery = useQuery({
    queryKey: queryKeys.bought(viewerId, soldIds),
    enabled: enabled && soldIds.length > 0,
    staleTime: 30_000,
    queryFn: () =>
      mapWithConcurrency(soldIds, 4, (auctionId) =>
        queryClient.fetchQuery({
          queryKey: queryKeys.auction(auctionId),
          queryFn: () => endpoints.getAuction(auctionId),
          staleTime: 30_000,
        }),
      ),
  });

  const purchases = useMemo(
    () => filterPurchasedDetails(detailsQuery.data ?? [], viewerId),
    [detailsQuery.data, viewerId],
  );

  return { auctionsQuery, detailsQuery, purchases };
}

// —— 变更 hooks 骨架 ——

export function useLogin() {
  return useMutation({ mutationFn: (input: LoginInput) => endpoints.login(input) });
}

export function useRegister() {
  return useMutation({ mutationFn: (input: RegisterInput) => endpoints.register(input) });
}

export function useLogout() {
  return useMutation({ mutationFn: () => endpoints.logout() });
}

export function usePlaceBid(auctionId: number) {
  return useMutation({ mutationFn: (form: BidForm) => endpoints.placeBid(auctionId, form) });
}

export function useSubmitListing() {
  return useMutation({ mutationFn: (input: ListingInput) => endpoints.submitListing(input) });
}

export function useResubmitListing() {
  return useMutation({
    mutationFn: (args: { listingId: number; input: ListingInput }) =>
      endpoints.resubmitListing(args.listingId, args.input),
  });
}

export function useReview() {
  return useMutation({
    mutationFn: (args: { auctionId: number; input: ReviewInput }) =>
      endpoints.reviewAuction(args.auctionId, args.input),
  });
}

export function useUnpublish() {
  return useMutation({ mutationFn: (auctionId: number) => endpoints.unpublishAuction(auctionId) });
}

export function useUploadImage() {
  return useMutation({ mutationFn: (data: string) => endpoints.uploadImage(data) });
}
