'use client';

import { useState } from 'react';
import { Image } from 'primereact/image';
import { Skeleton } from 'primereact/skeleton';
import { Card } from 'primereact/card';
import { MemberDetail } from '@/types';

interface PersonDisplayProps {
    memberDetails: MemberDetail;
}

const AVATAR_SIZE = 200;

type ImageState = 'loading' | 'loaded' | 'error';

export const PersonDisplay = ({ memberDetails }: PersonDisplayProps) => {
    const { name, imageSrc, position, bio } = memberDetails;
    const [imageState, setImageState] = useState<ImageState>('loading');

    // The image is always mounted (hidden while loading) so onLoad/onError can fire;
    // the skeleton sits on top until it does.
    const header = (
        <div className='flex justify-content-center'>
            <div
                style={{
                    position: 'relative',
                    width: AVATAR_SIZE,
                    height: AVATAR_SIZE,
                }}
            >
                {imageState === 'loading' && (
                    <Skeleton
                        width={`${AVATAR_SIZE}px`}
                        height={`${AVATAR_SIZE}px`}
                        borderRadius='50%'
                        className='absolute top-0 left-0'
                    />
                )}
                {imageState !== 'error' ? (
                    <Image
                        src={imageSrc}
                        alt={`Headshot of ${name}`}
                        width={String(AVATAR_SIZE)}
                        height={String(AVATAR_SIZE)}
                        preview
                        imageStyle={{
                            width: AVATAR_SIZE,
                            height: AVATAR_SIZE,
                            borderRadius: '50%',
                            objectFit: 'cover',
                            objectPosition: 'top',
                        }}
                        style={{
                            visibility:
                                imageState === 'loaded' ? 'visible' : 'hidden',
                        }}
                        onLoad={() => setImageState('loaded')}
                        onError={() => setImageState('error')}
                    />
                ) : (
                    <div
                        role='img'
                        aria-label={name}
                        style={{
                            width: AVATAR_SIZE,
                            height: AVATAR_SIZE,
                            borderRadius: '50%',
                            backgroundColor: '#f0f0f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '3rem',
                            color: '#666',
                        }}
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
