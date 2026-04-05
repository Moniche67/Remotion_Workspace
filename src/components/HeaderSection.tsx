import React from 'react';
import {LAYOUT, COLORS, FONTS} from './constants';

export interface HeaderSectionProps {
  seriesTitle?: string;
  subtitle?: string;
}

export const HeaderSection: React.FC<HeaderSectionProps> = ({
  seriesTitle = 'HARRY POTTER Close Reading',
  subtitle = 'EP01',
}) => (
  <div
    style={{
      position: 'absolute',
      left: LAYOUT.header.x,
      top: LAYOUT.header.y,
      width: LAYOUT.header.w,
      height: LAYOUT.header.h,
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 18,
      padding: '8px 4px',
      boxSizing: 'border-box',
    }}
  >
    <span
      style={{
        flex: 1,
        minWidth: 0,
        fontSize: 34,
        fontFamily: FONTS.sans,
        color: COLORS.textPrimary,
        letterSpacing: 0.8,
        fontWeight: 800,
        lineHeight: 1.15,
        textShadow: '0 1px 2px rgba(255,255,255,0.18)',
      }}
    >
      {seriesTitle}
    </span>
    {subtitle ? (
      <span
        style={{
          display: 'inline-flex',
          flexShrink: 0,
          alignItems: 'center',
          justifyContent: 'center',
          width: 'fit-content',
          padding: '8px 18px',
          marginRight: '20%',
          borderRadius: 999,
          background:
            'linear-gradient(180deg, rgba(80,111,89,0.94), rgba(61,91,69,0.94))',
          border: '1px solid rgba(255,255,255,0.24)',
          boxShadow: '0 8px 22px rgba(47, 72, 55, 0.22)',
          backdropFilter: 'blur(6px)',
          fontSize: 22,
          fontFamily: FONTS.sans,
          color: '#F7F2E8',
          letterSpacing: 1.6,
          fontWeight: 900,
          opacity: 1,
        }}
      >
        {subtitle}
      </span>
    ) : null}
  </div>
);

export default HeaderSection;
