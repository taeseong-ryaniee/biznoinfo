import { lookup } from '../../../lib/lookup';

export const GET = (request: Request) => lookup(request, process.env.DATA_GO_KR_KEY);
