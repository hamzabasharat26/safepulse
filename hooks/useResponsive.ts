// hooks/useResponsive.ts
import { useWindowDimensions } from 'react-native';

export const useResponsive = () => {
  const { width, height } = useWindowDimensions();
  
  return {
    isMobile:    width < 768,
    isTablet:    width >= 768 && width < 1024,
    isDesktop:   width >= 1024,
    sidebarOpen: width >= 768,
    columns:     width < 768 ? 1 : 2,
    width,
    height,
  };
};
