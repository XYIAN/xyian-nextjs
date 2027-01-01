import Image, { type ImageProps } from 'next/image';
import { ViewTransition } from 'react';
import { ProjectModel } from '@/types/projectGalleryTypes';
import { projectSlug } from '@/lib/projects';

interface ProjectPictureProps extends Pick<ImageProps, 'priority'> {
    project: ProjectModel;
    size: number;
}

/** A project's picture. It grows from its gallery card into the project's page, and back. */
const ProjectPicture = ({ project, size, priority }: ProjectPictureProps) => (
    <ViewTransition name={`project-${projectSlug(project.title)}`} share='fx-travel' default='none'>
        <Image
            src={project.imgSrc || '/svg-logos/XYIAN_Primary_clear.svg'}
            alt=''
            width={size}
            height={size}
            unoptimized
            priority={priority}
        />
    </ViewTransition>
);

export default ProjectPicture;
