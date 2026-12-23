export interface ProjectModel {
    id: number;
    title: string;
    imgSrc: string | undefined;
    description: string;
    longDetails: string;
    /** Public site, if there is one. Omit it when the site is offline or private. */
    url?: string;
    technologies: string[];
    features: string[];
    githubUrl?: string;
    demoUrl?: string;
    category: 'web' | 'mobile' | 'ai' | 'portfolio' | 'business';
    status: 'completed' | 'in-progress' | 'coming-soon';
    year: number;
}
