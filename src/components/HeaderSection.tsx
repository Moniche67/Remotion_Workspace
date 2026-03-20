import React from 'react';
import {LAYOUT, COLORS, FONTS} from './constants';

export interface HeaderSectionProps {
  seriesTitle?: string;
  subtitle?: string;
}

export const HeaderSection: React.FC<HeaderSectionProps> = ({
  seriesTitle = 'HARRY POTTER Close Reading',
  subtitle = 'Chapter 1 Episode 1',
}) => (
  <div
    style={{
      position: 'absolute',
      left: LAYOUT.header.x,
      top: LAYOUT.header.y,
      width: LAYOUT.header.w,
      height: LAYOUT.header.h,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'flex-end',
      gap: 6,
      paddingBottom: 10,
      borderBottom: '1px solid rgba(0,0,0,0.05)',
    }}
  >
    <span
      style={{
        fontSize: 42,
        fontFamily: FONTS.sans,
        color: COLORS.textPrimary,
        letterSpacing: 2,
        fontWeight: 800,
      }}
    >
      {seriesTitle}
    </span>
    <span
      style={{
        fontSize: 28,
        fontFamily: FONTS.sans,
        color: COLORS.textMuted,
        letterSpacing: 1,
        opacity: 0.8,
      }}
    >
      {subtitle}
    </span>
  </div>
);

export default HeaderSection;
