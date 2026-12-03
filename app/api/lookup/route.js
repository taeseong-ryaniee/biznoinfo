import { lookup } from '../../../lib/lookup.js';

export const GET = (request) => lookup(request, process.env.DATA_GO_KR_KEY);
