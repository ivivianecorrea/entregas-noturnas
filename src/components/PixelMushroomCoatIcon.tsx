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
  const cap = worn ? '#a93a28' : '#8b2f21';
  const capShade = '#661e14';
  const spot = '#f6e6cc';
  const gill = '#dec6a1';
  const coat = worn ? '#734834' : '#5e3928';
  const coatHi = '#8e5d45';
  const coatShade = '#3f2418';
  const toggle = '#d4aa62';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      className="block shrink-0"
      aria-hidden="true"
    >
      {/* Mushroom-cap collar / hood */}
      <rect x="5" y="1" width="6" height="1" fill={outline} />
      <rect x="4" y="2" width="1" height="2" fill={outline} />
      <rect x="11" y="2" width="1" height="2" fill={outline} />
      <rect x="5" y="2" width="6" height="2" fill={cap} />
      <rect x="9" y="2" width="2" height="2" fill={capShade} />
      <rect x="6" y="2" width="1" height="1" fill={spot} />
      <rect x="8" y="3" width="1" height="1" fill={spot} />

      {/* Pale gill ring */}
      <rect x="5" y="4" width="6" height="1" fill={gill} />

      {/* Shoulders & Sleeves */}
      <rect x="3" y="4" width="2" height="1" fill={outline} />
      <rect x="11" y="4" width="2" height="1" fill={outline} />
      <rect x="2" y="5" width="1" height="5" fill={outline} />
      <rect x="13" y="5" width="1" height="5" fill={outline} />
      <rect x="3" y="5" width="10" height="3" fill={coat} />
      <rect x="4" y="5" width="3" height="2" fill={coatHi} />
      <rect x="3" y="8" width="2" height="2" fill={coatShade} />
      <rect x="11" y="8" width="2" height="2" fill={coatShade} />
      <rect x="3" y="10" width="2" height="1" fill={outline} />
      <rect x="11" y="10" width="2" height="1" fill={outline} />

      {/* Velvety coat body */}
      <rect x="4" y="8" width="1" height="6" fill={outline} />
      <rect x="11" y="8" width="1" height="6" fill={outline} />
      <rect x="5" y="8" width="6" height="6" fill={coat} />
      <rect x="5" y="8" width="2" height="5" fill={coatHi} />
      <rect x="9" y="8" width="2" height="6" fill={coatShade} />

      {/* Center lapel seam & wooden toggles */}
      <rect x="7" y="5" width="2" height="9" fill={coatShade} />
      <rect x="7" y="7" width="2" height="1" fill={toggle} />
      <rect x="7" y="10" width="2" height="1" fill={toggle} />

      {/* Bottom hem mushroom-cap trim */}
      <rect x="5" y="13" width="6" height="1" fill={cap} />
      <rect x="6" y="13" width="1" height="1" fill={spot} />
      <rect x="9" y="13" width="1" height="1" fill={spot} />
      <rect x="5" y="14" width="6" height="1" fill={outline} />
    </svg>
  );
};
