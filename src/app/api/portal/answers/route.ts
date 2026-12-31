import { answersPost } from '@/portalServer/http';
import { LIVE } from '@/portalServer/live';

// Never made ahead of time and never kept: each request is answered when it comes.
export const dynamic = 'force-dynamic';

export const POST = (request: Request) => answersPost(request, LIVE);
