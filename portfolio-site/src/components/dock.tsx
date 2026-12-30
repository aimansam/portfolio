// Dock from the Magic UI portfolio template (MIT, see LICENSE-magicui). Changed: no magnification for reduced motion.
import { cn } from 'cn';
import { motion, type MotionValue, useMotionValue, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { createContext, type ReactNode, useContext, useRef } from 'react';

const SIZE = 40;
const ICON = 20;
const DISTANCE = 100;
const SPRING = { mass: 0.1, stiffness: 150, damping: 12 };

const DockContext = createContext<{ mouseX: MotionValue<number>; magnified: number } | null>(null);

export function Dock({ className, children, label }: { className?: string; children: ReactNode; label: string }) {
  const mouseX = useMotionValue(Infinity);
  const magnified = useReducedMotion() ? SIZE : 60;
  return (
    <DockContext.Provider value={{ mouseX, magnified }}>
      <motion.nav
        aria-label={label}
        onMouseMove={(event) => mouseX.set(event.clientX)}
        onMouseLeave={() => mouseX.set(Infinity)}
        className={cn('mx-auto flex w-max items-end justify-center overflow-visible rounded-full border', className)}
      >
        {children}
      </motion.nav>
    </DockContext.Provider>
  );
}

export function DockIcon({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  const { mouseX, magnified } = useContext(DockContext)!;
  const distance = useTransform(mouseX, (x) => {
    const box = ref.current?.getBoundingClientRect() ?? { x: 0, width: 0 };
    return x - box.x - box.width / 2;
  });
  const range = [-DISTANCE, 0, DISTANCE];
  const size = useSpring(useTransform(distance, range, [SIZE, magnified, SIZE]), SPRING);
  const icon = useSpring(useTransform(distance, range, [ICON, magnified / 2, ICON]), SPRING);
  return (
    <motion.span ref={ref} style={{ width: size, height: size }} className={cn('flex shrink-0 items-center justify-center rounded-full', className)}>
      <motion.span style={{ width: icon, height: icon }} className="flex items-center justify-center [&>svg]:size-full">
        {children}
      </motion.span>
    </motion.span>
  );
}
