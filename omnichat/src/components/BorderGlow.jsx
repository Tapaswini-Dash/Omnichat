import { useRef, useState, useCallback, useEffect } from 'react';

const BorderGlow = ({
  children,
  borderRadius = 8,
  colors = ['#ff6b35', '#f7931e', '#ffd700'],
  borderWidth = 1,
  alwaysOn = false,
}) => {
  const containerRef = useRef(null);
  const [isHovering, setIsHovering] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });

  // Auto animate position when alwaysOn
  useEffect(() => {
    if (!alwaysOn) return;
    let frame;
    let angle = 0;
    const animate = () => {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        angle += 0.02;
        const cx = rect.width / 2 + Math.cos(angle) * (rect.width / 2);
        const cy = rect.height / 2 + Math.sin(angle) * (rect.height / 2);
        setCursorPos({ x: cx, y: cy });
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [alwaysOn]);

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
      onMouseMove={(e) => {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) setCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      style={{ position: 'relative', display: 'inline-block', width: '100%' }}
    >
      {children}

      {(isHovering || alwaysOn) && (
        <div
          style={{
            position: 'absolute',
            top: `-${borderWidth}px`,
            left: `-${borderWidth}px`,
            right: `-${borderWidth}px`,
            bottom: `-${borderWidth}px`,
            borderRadius: `${borderRadius}px`,
            background: `radial-gradient(circle 80px at ${cursorPos.x}px ${cursorPos.y}px, 
              ${colors[0]}, 
              ${colors[1]} 40%,
              ${colors[2]} 60%,
              rgba(255, 255, 255, 0.03) 100%
            )`,
            WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
            WebkitMaskComposite: 'xor',
            maskComposite: 'exclude',
            padding: `${borderWidth}px`,
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  );
};

export default BorderGlow;