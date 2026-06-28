import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface AnimatedSectionProps {
    children: React.ReactNode;
    className?: string;
    /** Delay in seconds before the animation starts */
    delay?: number;
    /** How far the element travels during the parallax (px). Set to 0 to skip parallax. */
    parallax?: number;
    /** Direction of the entrance slide: 'up' | 'down' | 'left' | 'right' | 'none' */
    direction?: 'up' | 'down' | 'left' | 'right' | 'none';
    /** Amount of viewport intersection needed to trigger (0-1) */
    amount?: number;
    /** Override the motion.div tag with another element */
    as?: keyof typeof motion;
}

/**
 * Shared animation wrapper for all frontend sections.
 * - Slides + fades in when it enters the viewport (whileInView)
 * - Optionally applies a subtle parallax Y offset while scrolling through
 */
export function AnimatedSection({
    children,
    className = '',
    delay = 0,
    parallax = 40,
    direction = 'up',
    amount = 0.12,
}: AnimatedSectionProps) {
    const ref = useRef<HTMLDivElement>(null);
    const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
    const y = useTransform(scrollYProgress, [0, 1], [parallax / 2, -parallax / 2]);

    const offsetMap = {
        up:    { x: 0,   y: 30 },
        down:  { x: 0,   y: -30 },
        left:  { x: -30, y: 0 },
        right: { x: 30,  y: 0 },
        none:  { x: 0,   y: 0 },
    };

    const initial = { opacity: 0, ...offsetMap[direction], scale: direction === 'none' ? 1 : 0.95 };
    const animate = { opacity: 1, x: 0, y: 0, scale: 1 };

    return (
        <div ref={ref} className={`relative ${className}`}>
            <motion.div
                style={parallax > 0 ? { y } : undefined}
                initial={initial}
                whileInView={animate}
                viewport={{ once: true, amount }}
                transition={{ 
                    type: "spring",
                    stiffness: 70,
                    damping: 20,
                    mass: 1,
                    delay,
                }}
            >
                {children}
            </motion.div>
        </div>
    );
}

/**
 * Lightweight fade-in with no parallax — ideal for cards and inline items.
 */
export function FadeIn({
    children,
    className = '',
    delay = 0,
    direction = 'up',
    amount = 0.1,
}: Omit<AnimatedSectionProps, 'parallax'>) {
    const offsetMap = {
        up:    { x: 0,   y: 40 },
        down:  { x: 0,   y: -40 },
        left:  { x: -40, y: 0 },
        right: { x: 40,  y: 0 },
        none:  { x: 0,   y: 0 },
    };

    return (
        <motion.div
            className={className}
            initial={{ opacity: 0, ...offsetMap[direction], scale: 0.96 }}
            whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
            viewport={{ once: true, amount }}
            transition={{ 
                type: "spring",
                stiffness: 80,
                damping: 20,
                mass: 1,
                delay 
            }}
        >
            {children}
        </motion.div>
    );
}

export default AnimatedSection;
