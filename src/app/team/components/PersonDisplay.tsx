'use client';

import { useState } from 'react';
import { Image } from 'primereact/image';
import { Skeleton } from 'primereact/skeleton';
import { Card } from 'primereact/card';
import { MemberDetail } from '@/types';

interface PersonDisplayProps {
    memberDetails: MemberDetail;
}

type ImageState = 'loading' | 'loaded' | 'error';

export const PersonDisplay = ({ memberDetails }: PersonDisplayProps) => {
    const { name, imageSrc, position, bio } = memberDetails;
    const [imageState, setImageState] = useState<ImageState>('loading');

    // The image is always mounted and visible, layered over the skeleton. The page is
    // static HTML, so a cached image can finish loading before React hydrates and
    // attaches onLoad; nothing may depend on that event to make the image visible.
    const header = (
        <div className='flex justify-content-center'>
            <div className='avatar'>
                {imageState === 'loading' && (
                    <Skeleton
                        shape='circle'
                        size='100%'
                        className='absolute top-0 left-0'
                    />
                )}
                {imageState !== 'error' ? (
                    <Image
                        src={imageSrc}
                        alt={`Headshot of ${name}`}
                        preview
                        imageClassName='avatar__image'
                        onLoad={() => setImageState('loaded')}
                        onError={() => setImageState('error')}
                    />
                ) : (
                    <div
                        role='img'
                        aria-label={name}
                        className='avatar__fallback'
                    >
                        {name.charAt(0)}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <Card
            header={header}
            title={<h3 className='p-0 m-0'>{name}</h3>}
            subTitle={position}
            className='w-full m-3 p-3 custom-card'
        >
            <p className='pb-1'>{bio}</p>
        </Card>
    );
};
