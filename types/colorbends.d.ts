declare module '@/components/ColorBends' {
  import { CSSProperties } from 'react';
  
  interface ColorBendsProps {
    className?: string;
    style?: CSSProperties;
    rotation?: number;
    speed?: number;
    colors?: string[];
    transparent?: boolean;
    autoRotate?: number;
    scale?: number;
    frequency?: number;
    warpStrength?: number;
    mouseInfluence?: number;
    parallax?: number;
    noise?: number;
  }
  
  export default function ColorBends(props: ColorBendsProps): JSX.Element;
}
