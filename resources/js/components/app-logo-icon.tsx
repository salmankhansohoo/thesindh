import { SVGAttributes } from 'react';

export default function AppLogoIcon(props: SVGAttributes<SVGElement>) {
    return (
        <svg {...props} viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            {/* Unique Content Management + Page Builder Icon */}
            
            {/* Dynamic background with gradient-like effect */}
            <defs>
                <linearGradient id="cmsGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" style={{stopColor: 'currentColor', stopOpacity: 0.1}}/>
                    <stop offset="100%" style={{stopColor: 'currentColor', stopOpacity: 0.05}}/>
                </linearGradient>
            </defs>
            
            {/* Main container with unique shape */}
            <path 
                d="M3 6C3 4.34315 4.34315 3 6 3H18C19.6569 3 21 4.34315 21 6V18C21 19.6569 19.6569 21 18 21H6C4.34315 21 3 19.6569 3 18V6Z" 
                fill="url(#cmsGradient)"
            />
            
            {/* Creative page builder elements - overlapping and dynamic */}
            
            {/* Main content block with unique perspective */}
            <path 
                d="M5 7L5 17L15 17L15 7L5 7ZM7 9L13 9L13 15L7 15L7 9Z" 
                fill="currentColor" 
                opacity="0.9"
            />
            
            {/* Floating content blocks with 3D effect */}
            <path 
                d="M9 5L9 11L17 11L17 5L9 5ZM11 7L15 7L15 9L11 9L11 7Z" 
                fill="currentColor" 
                opacity="0.7"
            />
            
            <path 
                d="M11 13L11 19L19 19L19 13L11 13ZM13 15L17 15L17 17L13 17L13 15Z" 
                fill="currentColor" 
                opacity="0.6"
            />
            
            {/* Dynamic connection lines with curves */}
            <path 
                d="M15 8Q17 8 17 10M15 16Q17 16 17 18" 
                stroke="currentColor" 
                strokeWidth="2" 
                strokeLinecap="round"
                fill="none"
                opacity="0.4"
            />
            
            {/* Creative content indicators - not just dots */}
            <path 
                d="M8 8L9 8L9 9L8 9L8 8ZM10 8L11 8L11 9L10 9L10 8Z" 
                fill="currentColor" 
                opacity="0.8"
            />
            
            <path 
                d="M12 14L13 14L13 15L12 15L12 14ZM14 14L15 14L15 15L14 15L14 14Z" 
                fill="currentColor" 
                opacity="0.8"
            />
            
            {/* Unique management interface - creative dots */}
            <circle cx="18" cy="8" r="1.2" fill="currentColor" opacity="0.6"/>
            <circle cx="18" cy="11" r="0.8" fill="currentColor" opacity="0.6"/>
            <circle cx="18" cy="14" r="1.2" fill="currentColor" opacity="0.6"/>
            <circle cx="18" cy="17" r="0.8" fill="currentColor" opacity="0.6"/>
            
            {/* Creative accent elements */}
            <path 
                d="M6 6L7 6L7 7L6 7L6 6ZM16 6L17 6L17 7L16 7L16 6Z" 
                fill="currentColor" 
                opacity="0.4"
            />
            
            {/* Dynamic flow indicator */}
            <path 
                d="M7 12L9 12M7 13L8 13" 
                stroke="currentColor" 
                strokeWidth="1.5" 
                strokeLinecap="round"
                opacity="0.5"
            />
        </svg>
    );
}
