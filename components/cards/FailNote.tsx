// 한 출처만 실패했을 때 그 카드에 보이는 안내.
import { Alert } from '../lucian/Alert';

import type { ReactNode } from 'react';

export const FailNote = ({
  title,
  log,
  children = '다른 항목은 그대로 볼 수 있어요. 잠시 후 다시 조회해 주세요.',
}: {
  title: string;
  log?: string;
  children?: ReactNode;
}) => (
  <div>
    <Alert kind="bad" title={title} log={log}>
      {children}
    </Alert>
  </div>
);
