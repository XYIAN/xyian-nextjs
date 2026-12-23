import type { AboutSection } from '@/types';

export const FOUNDER_STORY =
    'Kyle Dilbeck founded XYIAN Software in 2024 and ran it as CEO and lead developer. Today he guides the team as founder and technical advisor, and his primary full-time role is at CPT Group, Inc.';

/** The About page, top to bottom. Each entry names its own layout, so the order is free to change. */
export const ABOUT_SECTIONS: AboutSection[] = [
    {
        id: 1,
        layout: 'hero',
        linkToTeam: true,
        text: `At XYIAN Software, we're passionate about helping businesses-especially small businesses-unlock their potential through transformative digital solutions.`,
        title: 'Welcome to XYS',
        imageSrc:
            'https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/xLogo_black%20-%201.png?raw=true',
    },
    {
        id: 2,
        layout: 'split',
        imageOnRight: true,
        text: `Founded with a vision to make innovative technology accessible and practical, we combine our skills in custom software, mobile app development, web solutions, cloud integration, and AI to bring our clients' ideas to life.`,
        imageSrc:
            'https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/xLogo_black%20-%202.png?raw=true',
    },
    {
        id: 3,
        layout: 'card',
        text: `Our team is known for working seamlessly together, allowing us to deliver quality products quickly and efficiently. We value transparency, especially in finances, so our clients always feel informed and supported throughout the process.`,
    },
    {
        id: 4,
        layout: 'quote',
        text: `From initial consultations where we discuss project scope, costs, and timelines, to providing a 6-month support package after project delivery, we're with you every step of the way.`,
        title: 'Guided Approach',
    },
    {
        id: 5,
        layout: 'photo',
        text: `Staying ahead of tech trends is essential to us, so we're always testing and integrating new, secure innovations to ensure our clients remain competitive in a rapidly evolving landscape.`,
        imageSrc:
            'https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/xLogo_black%20-%205.png?raw=true',
    },
    {
        id: 6,
        layout: 'hero',
        text: `For us, the reward is in seeing how our solutions help modernize businesses, streamline operations, and truly improve our clients' lives.`,
        title: 'We love to help you!',
        imageSrc:
            'https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/xLogo_black%20-%203.png?raw=true',
    },
    {
        id: 7,
        layout: 'split',
        text: `We aim to build relationships that fit each client's unique needs and are here to support you, whether you're looking for a long-term tech partner or a team for a single project.`,
        imageSrc:
            'https://github.com/XYIANSoftware/images/blob/main/logos_XYIAN/xLogo_black%20-%202.png?raw=true',
    },
    {
        id: 8,
        layout: 'card',
        text: `Our mission is simple: to grow and help more clients by demonstrating our commitment to excellence and our proven track record.`,
    },
    {
        id: 9,
        layout: 'quote',
        text: `We’re here to be your trusted partner in building impactful software solutions, so you can focus on what you do best—your business, your product, and your goals. With us handling the software, you won’t have to worry about the details. Let’s connect and see how we can help turn your vision into reality with seamless, stress-free solutions.`,
        title: 'What to expect with XYS',
    },
];
