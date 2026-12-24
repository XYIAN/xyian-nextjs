import { PROJECT_LIST } from '@/constants/projectList';
import { SITE } from '@/constants/site';
import { ProjectModel } from '@/types';

/** URL slug for a project, e.g. "XYIAN Fitness" -> "xyian-fitness". */
export const projectSlug = (title: string): string =>
    title
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');

export const projectHref = (project: Pick<ProjectModel, 'title'>): string =>
    `/projectGallery/${projectSlug(project.title)}`;

export const getProjectBySlug = (slug: string): ProjectModel | undefined =>
    PROJECT_LIST.find((project) => projectSlug(project.title) === slug);

export const STATUS_LABEL: Record<ProjectModel['status'], string> = {
    completed: 'Completed',
    'in-progress': 'In Progress',
    'coming-soon': 'Coming Soon',
};

export const STATUS_SEVERITY: Record<
    ProjectModel['status'],
    'success' | 'warning' | 'info'
> = {
    completed: 'success',
    'in-progress': 'warning',
    'coming-soon': 'info',
};

export const CATEGORY_LABEL: Record<ProjectModel['category'], string> = {
    web: 'Web Development',
    mobile: 'Mobile Apps',
    ai: 'AI & Machine Learning',
    portfolio: 'Portfolio',
    business: 'Business',
};

/** The project's year, and whether it is older than the company. */
export const projectDate = ({ year }: Pick<ProjectModel, 'year'>): string =>
    year < SITE.foundedYear ? `${year}, before XYIAN was founded` : `${year}`;

export interface ProjectFilters {
    search: string;
    category: ProjectModel['category'] | null;
    status: ProjectModel['status'] | null;
}

/** Case-insensitive search over title, description and technologies, plus exact category/status filters. */
export const filterProjects = (
    projects: readonly ProjectModel[],
    { search, category, status }: ProjectFilters
): ProjectModel[] => {
    const term = search.trim().toLowerCase();
    return projects.filter(
        (project) =>
            (!term ||
                project.title.toLowerCase().includes(term) ||
                project.description.toLowerCase().includes(term) ||
                project.technologies.some((tech) =>
                    tech.toLowerCase().includes(term)
                )) &&
            (!category || project.category === category) &&
            (!status || project.status === status)
    );
};
