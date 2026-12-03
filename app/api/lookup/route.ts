import { lookup } from '../../../lib/lookup';
import { openStore } from '../../../lib/store';

export const GET = (request: Request) => lookup(request, process.env.DATA_GO_KR_KEY, openStore());
