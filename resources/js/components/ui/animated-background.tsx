import React, { useMemo } from 'react';

export interface FloatingOrbConfig {
  size: number;
  color: string;
  delay: number;
  duration: number;
  x: number;
  y: number;
}

export interface AnimatedBackgroundProps {
  orbs?: FloatingOrbConfig[];
  particleCount?: number;
  showGridOverlay?: boolean;
  backgroundGradient?: string;
  className?: string;
}

const FloatingOrb: React.FC<{
  size: number;
  color: string;
  delay: number;
  duration: number;
  initialX: number;
  initialY: number;
}> = ({ size, color, delay, duration, initialX, initialY }) => (
  <div
    className="floating-orb"
    style={{
      width: size,
      height: size,
      background: color,
      left: `${initialX}%`,
      top: `${initialY}%`,
      animationDelay: `${delay}s`,
      animationDuration: `${duration}s`,
    }}
  />
);

const Particle: React.FC<{ index: number }> = () => {
  // Use useMemo so the style doesn't change on re-render, keeping animations smooth
  const style = useMemo(() => ({
    left: `${Math.random() * 100}%`,
    delay: Math.random() * 5,
    duration: 15 + Math.random() * 10,
    size: 2 + Math.random() * 3,
  }), []);

  return (
    <div
      className="particle"
      style={{
        left: style.left,
        width: style.size,
        height: style.size,
        animationDelay: `${style.delay}s`,
        animationDuration: `${style.duration}s`,
      }}
    />
  );
};

export const defaultOrbs: FloatingOrbConfig[] = [
  { size: 400, color: 'radial-gradient(circle, rgba(139, 0, 0, 0.4) 0%, transparent 70%)', delay: 0, duration: 20, x: 10, y: 20 },
  { size: 300, color: 'radial-gradient(circle, rgba(30, 58, 138, 0.35) 0%, transparent 70%)', delay: 2, duration: 25, x: 70, y: 60 },
  { size: 350, color: 'radial-gradient(circle, rgba(153, 27, 27, 0.3) 0%, transparent 70%)', delay: 4, duration: 22, x: 80, y: 10 },
  { size: 250, color: 'radial-gradient(circle, rgba(30, 64, 175, 0.35) 0%, transparent 70%)', delay: 1, duration: 18, x: 20, y: 70 },
  { size: 200, color: 'radial-gradient(circle, rgba(185, 28, 28, 0.25) 0%, transparent 70%)', delay: 3, duration: 24, x: 50, y: 40 },
];

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({
  orbs = defaultOrbs,
  particleCount = 30,
  showGridOverlay = true,
  backgroundGradient = 'linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%)',
  className = '',
}) => {
  return (
    <div
      className={`animated-background-container ${className}`}
      style={{ background: backgroundGradient }}
    >
      <div className="animated-background">
        {orbs.map((orb, idx) => (
          <FloatingOrb
            key={idx}
            size={orb.size}
            color={orb.color}
            delay={orb.delay}
            duration={orb.duration}
            initialX={orb.x}
            initialY={orb.y}
          />
        ))}

        {Array.from({ length: particleCount }).map((_, i) => (
          <Particle key={i} index={i} />
        ))}

        {showGridOverlay && <div className="grid-overlay" />}
      </div>
      
      <style>{`
        .animated-background-container {
          position: absolute;
          inset: 0;
          overflow: hidden;
          z-index: 0;
        }

        .animated-background {
          position: absolute;
          inset: 0;
          overflow: hidden;
        }

        .floating-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(60px);
          animation: float infinite ease-in-out;
          will-change: transform;
        }

        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          25% { transform: translate(30px, -40px) scale(1.05); }
          50% { transform: translate(-20px, 20px) scale(0.95); }
          75% { transform: translate(40px, 30px) scale(1.02); }
        }

        .particle {
          position: absolute;
          bottom: -10px;
          background: rgba(255, 255, 255, 0.6);
          border-radius: 50%;
          animation: rise infinite linear;
        }

        @keyframes rise {
          0% { transform: translateY(0) rotate(0deg); opacity: 0; }
          10% { opacity: 0.8; }
          90% { opacity: 0.4; }
          100% { transform: translateY(-100vh) rotate(720deg); opacity: 0; }
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          opacity: 0.07;
          background-image: 
            radial-gradient(#ffffff 2px, transparent 2px),
            radial-gradient(#ffffff 2px, transparent 2px);
          background-size: 40px 40px;
          background-position: 0 0, 20px 20px;
        }
      `}</style>
    </div>
  );
};

export default AnimatedBackground;
