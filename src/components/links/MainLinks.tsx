import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
    faInstagram,
    faLinkedin,
    faXTwitter,
} from '@fortawesome/free-brands-svg-icons';

export interface MainLinksProps {
    className?: string;
}
export const MainLinks = ({ className }: MainLinksProps) => {
    return (
        <div
            className={`mainLinks flex flex-column p-4 justify-content-center text-center align-items-center footer ${className ?? ''}`}
        >
            <div className='z-50'>
                <ul className='links justify-content-center'>
                    <li className='links-list'>
                        <a
                            className='linkedIn'
                            aria-label='XYIAN on LinkedIn'
                            href='https://www.linkedin.com/company/xyian/'
                            target='_blank'
                            rel='noopener noreferrer'
                        >
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <FontAwesomeIcon
                                className='iconLogoSizes'
                                aria-hidden='true'
                                icon={faLinkedin}
                            />
                        </a>
                    </li>
                    <li>
                        <a
                            className='twitter'
                            aria-label='XYIAN on X'
                            href='https://x.com/XYIANSoftware'
                            target='_blank'
                            rel='noopener noreferrer'
                        >
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <FontAwesomeIcon
                                className='iconLogoSizes'
                                aria-hidden='true'
                                icon={faXTwitter}
                            />
                        </a>
                    </li>
                    <li>
                        <a
                            className='instagram'
                            aria-label='XYIAN on Instagram'
                            href='https://www.instagram.com/xyiansoftware/'
                            target='_blank'
                            rel='noopener noreferrer'
                        >
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <span aria-hidden='true'></span>
                            <FontAwesomeIcon
                                className='iconLogoSizes'
                                aria-hidden='true'
                                icon={faInstagram}
                            />
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    );
};
