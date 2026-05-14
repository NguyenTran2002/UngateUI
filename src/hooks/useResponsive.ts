import { useState, useEffect } from "react";

interface ResponsiveState {
  isMobile: boolean;   // < 640px
  isTablet: boolean;   // 640-1023px
  isDesktop: boolean;  // >= 1024px
}

export function useResponsive(): ResponsiveState {
  const [state, setState] = useState<ResponsiveState>(() => getState());

  useEffect(() => {
    const handleResize = () => setState(getState());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return state;
}

function getState(): ResponsiveState {
  const w = window.innerWidth;
  return {
    isMobile: w < 640,
    isTablet: w >= 640 && w < 1024,
    isDesktop: w >= 1024,
  };
}
