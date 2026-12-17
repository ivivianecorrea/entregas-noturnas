import React from 'react';

interface PixelMushroomCoatIconProps {
  size?: number;
  worn?: boolean;
}

export const PixelMushroomCoatIcon: React.FC<PixelMushroomCoatIconProps> = ({
  size = 20,
  worn = false,
}) => {
  const outline = '#120a03';
  const main = worn ? '#8d362b' : '#6d251f';
  const highlight = '#b54d3e';
  const shade = '#4a1814';
  const gill = '#e8d4ad';
  const spot = '#f6e7c8';
  const stem = '#3d2316';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0"
      aria-hidden="true"
    >
      {/* Scalloped mushroom cap hood */}
      <rect x="5" y="1" width="6" height="1" fill={outline} />
      <rect x="4" y="2" width="1" height="2" fill={outline} />
      <rect x="11" y="2" width="1" height="2" fill={outline} />
      <rect x="5" y="2" width="6" height="2" fill={main} />
      <rect x="5" y="2" width="2" height="1" fill={highlight} />
      <rect x="6" y="2" width="1" height="1" fill={spot} />
      <rect x="9" y="3" width="1" height="1" fill={spot} />
      {/* Fluted gill collar */}
      <rect x="4" y="4" width="8" height="1" fill={gill} />

      {/* Shoulders & Sleeves */}
      <rect x="3" y="4" width="1" height="1" fill={outline} />
      <rect x="12" y="4" width="1" height="1" fill={outline} />
      <rect x="2" y="5" width="1" height="5" fill={outline} />
      <rect x="13" y="5" width="1" height="5" fill={outline} />
      <rect x="3" y="5" width="10" height="3" fill={main} />
      <rect x="4" y="5" width="2" height="2" fill={highlight} />
      <rect x="10" y="6" width="1" height="1" fill={spot} />
      <rect x="3" y="8" width="2" height="1" fill={shade} />
      <rect x="11" y="8" width="2" height="1" fill={shade} />
      <rect x="3" y="9" width="2" height="1" fill={gill} />
      <rect x="11" y="9" width="2" height="1" fill={gill} />
      <rect x="3" y="10" width="2" height="1" fill={outline} />
      <rect x="11" y="10" width="2" height="1" fill={outline} />

      {/* Coat body & cream gill hem */}
      <rect x="4" y="8" width="1" height="6" fill={outline} />
      <rect x="11" y="8" width="1" height="6" fill={outline} />
      <rect x="5" y="8" width="6" height="5" fill={main} />
      <rect x="5" y="8" width="2" height="4" fill={highlight} />
      <rect x="5" y="10" width="1" height="1" fill={spot} />
      <rect x="9" y="8" width="2" height="5" fill={shade} />
      <rect x="5" y="13" width="6" height="1" fill={gill} />

      {/* Center placket & wood buttons */}
      <rect x="7" y="5" width="2" height="8" fill={shade} />
      <rect x="7" y="6" width="1" height="1" fill={stem} />
      <rect x="7" y="9" width="1" height="1" fill={stem} />
      <rect x="7" y="12" width="1" height="1" fill={stem} />

      {/* Bottom outline */}
      <rect x="5" y="14" width="6" height="1" fill={outline} />
    </svg>
  );
};
