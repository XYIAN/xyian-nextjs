import { sessionDelete, sessionGet, sessionPost } from '@/portalServer/http';
import { LIVE } from '@/portalServer/live';

// Never made ahead of time and never kept: each request is answered when it comes.
export const dynamic = 'force-dynamic';

export const GET = (request: Request) => sessionGet(request, LIVE);
export const POST = (request: Request) => sessionPost(request, LIVE);
export const DELETE = (request: Request) => sessionDelete(request, LIVE);
