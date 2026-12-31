import { mineGet } from '@/portalServer/http';
import { LIVE } from '@/portalServer/live';

// Never made ahead of time and never kept: each request is answered when it comes.
export const dynamic = 'force-dynamic';

export const GET = (request: Request) => mineGet(request, LIVE);
