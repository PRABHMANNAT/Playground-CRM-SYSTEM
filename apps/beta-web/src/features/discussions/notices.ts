import { useEffect, useState } from 'react';
import type { DiscussionNotice } from '../../../../../shared/discussions';
import { DISCUSSION_NOTICES_CHANGED, discussionApi } from './api';

export function useDiscussionNotices(scope: string, projectId: string) {
  const [current, setCurrent] = useState<{ scope: string; items: DiscussionNotice[] }>();
  useEffect(() => {
    if (!projectId || !scope) return;
    let controller: AbortController | undefined;
    const refresh = () => {
      if (document.visibilityState === 'hidden') return;
      controller?.abort();
      const request = new AbortController();
      controller = request;
      void discussionApi.notices(projectId, request.signal).then((items) => {
        if (!request.signal.aborted) setCurrent({ scope, items });
      }).catch(() => {});
    };
    refresh();
    const tick = window.setInterval(refresh, 45000);
    window.addEventListener(DISCUSSION_NOTICES_CHANGED, refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller?.abort();
      window.clearInterval(tick);
      window.removeEventListener(DISCUSSION_NOTICES_CHANGED, refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [projectId, scope]);
  return current?.scope === scope ? current.items : [];
}
