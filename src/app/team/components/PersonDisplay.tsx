'use client';

import { getImageProps } from 'next/image';
import { useCallback, useState } from 'react';
import { Image } from 'primereact/image';
import { Skeleton } from 'primereact/skeleton';
import { Card } from 'primereact/card';
import { MemberDetail } from '@/types';

interface PersonDisplayProps {
    memberDetails: MemberDetail;
}

type ImageState = 'loading' | 'loaded' | 'error';

/** The photo from our own image service: smaller, and no request to where it is stored. */
const photo = (src: string, size: number) =>
    getImageProps({ src, alt: '', width: size, height: size }).props.src;

export const PersonDisplay = ({ memberDetails }: PersonDisplayProps) => {
    const { name, imageSrc, position, bio } = memberDetails;
    const [imageState, setImageState] = useState<ImageState>('loading');

    // It can also have loaded or failed by then, and neither event is repeated.
    const checkEarly = useCallback((avatar: HTMLDivElement | null) => {
        const img = avatar?.querySelector('img');
        if (img?.complete) setImageState(img.naturalWidth > 0 ? 'loaded' : 'error');
    }, []);

    // The image is always mounted and visible, layered over the skeleton. The page is
    // static HTML, so a cached image can finish loading before React hydrates and
    // attaches onLoad; nothing may depend on that event to make the image visible.
    const header = (
        <div className='flex justify-content-center'>
            <div className='avatar' ref={checkEarly}>
                {imageState === 'loading' && (
                    <Skeleton
                        size='100%'
                        className='absolute top-0 left-0'
                    />
                )}
                {imageState !== 'error' ? (
                    <Image
                        src={photo(imageSrc, 200)}
                        zoomSrc={photo(imageSrc, 1024)}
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
