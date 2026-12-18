import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from './hooks';

/**
 * 订阅场次实时事件（FR-30 SSE）。收到事件后只让详情和出价历史重新拉取。
 * 后端尚未部署 SSE 时（首次连接失败），主动关闭连接并退回轮询，避免持续 404 重连。
 * 返回连接是否正常（收到过 ready）。
 */
export function useAuctionEvents(auctionId: number, enabled: boolean): boolean {
  const queryClient = useQueryClient();
  const [live, setLive] = useState(false);

  useEffect(() => {
    if (!enabled || typeof EventSource === 'undefined') {
      setLive(false);
      return;
    }

    let source: EventSource | null = new EventSource(`/api/auctions/${auctionId}/events`);
    let receivedReady = false;

    const refresh = () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.auction(auctionId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bidHistory(auctionId) });
    };

    source.addEventListener('ready', () => {
      receivedReady = true;
      setLive(true);
    });
    for (const name of ['bid', 'closed', 'withdrawn']) {
      source.addEventListener(name, refresh);
    }
    source.onerror = () => {
      setLive(false);
      if (!receivedReady) {
        source?.close();
        source = null;
      }
      // 已收到过 ready 的断线交给 EventSource 自动重连，重连成功后再次收到 ready。
    };

    return () => {
      source?.close();
      setLive(false);
    };
  }, [auctionId, enabled, queryClient]);

  return live;
}
