import { SITE } from '@/constants/site';
import type { IdeaPiece } from '@/constants/ideaPieces';
import type { ProjectModel } from '@/types';

/** /showcase exists only in builds that set this, so production stays without it until launch. */
export const SHOWCASE_ENABLED = process.env.NEXT_PUBLIC_SHOWCASE === 'on';

export interface ProjectMatch {
    project: ProjectModel;
    /** The chosen pieces this project shows. */
    shared: IdeaPiece[];
}

/** Projects that show at least one chosen piece, best match first. */
export const matchProjects = (
    projects: readonly ProjectModel[],
    pieces: readonly IdeaPiece[]
): ProjectMatch[] =>
    projects
        .map((project) => ({
            project,
            shared: pieces.filter(({ features }) =>
                features.some((feature) => project.features.includes(feature))
            ),
        }))
        .filter(({ shared }) => shared.length > 0)
        .sort((a, b) => b.shared.length - a.shared.length);

const PARAM = 'with';

/** The address of an idea, such as "/showcase?with=bookings,payments". */
export const ideaHref = (pieces: readonly IdeaPiece[]): string =>
    pieces.length ? `/showcase?${PARAM}=${pieces.map(({ id }) => id).join(',')}` : '/showcase';

/** The pieces an address names, in its order. Unknown and repeated ones are ignored. */
export const piecesFromParams = (
    params: Pick<URLSearchParams, 'get'>,
    pieces: readonly IdeaPiece[]
): IdeaPiece[] =>
    [...new Set((params.get(PARAM) ?? '').split(','))].flatMap(
        (id) => pieces.find((piece) => piece.id === id) ?? []
    );

/** A mailto link that starts the conversation with what the visitor picked. */
export const ideaEmail = (pieces: readonly IdeaPiece[]): string => {
    const body = [
        'Hi, I have an idea for something with:',
        ...pieces.map(({ label }) => `- ${label}`),
        '',
        'A bit more about it:',
        '',
    ].join('\r\n');
    return `mailto:${SITE.email}?subject=${encodeURIComponent('An idea to build')}&body=${encodeURIComponent(body)}`;
};

/** Up to `count` different pieces, chosen with `random` (0 to 1, like Math.random). */
export const pickPieces = (
    pieces: readonly IdeaPiece[],
    count: number,
    random: () => number = Math.random
): IdeaPiece[] => {
    const left = [...pieces];
    const picked: IdeaPiece[] = [];
    while (picked.length < count && left.length > 0) {
        picked.push(...left.splice(Math.floor(random() * left.length), 1));
    }
    return picked;
};
