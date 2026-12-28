import React from 'react';
import PropTypes from 'prop-types';
import { Text } from '@react-three/drei';
import * as THREE from 'three';
import { useSignalKPaths } from '../../hooks/useSignalK';
import { convertSpeedUnit } from '../../utils/UnitConversions';
import { boatHeading, currentOffBow } from './relativeAngle';
import useTheme from '../../theme/useTheme';

// Constants for configuration
const CURRENT_OFFSET = 0.7;
const FONT_SIZE = 0.5;
const CURRENT_PATHS = [
  'environment.current',
  'navigation.headingTrue',
  'navigation.courseOverGroundTrue',
  'navigation.speedOverGround',
];

const CurrentArrow = ({
  position,
  rotation,
  speed,
  color,
  fontSize = FONT_SIZE,
  textPosition = [0, 0.8, 0],
  arrowSize = 1,
}) => {
  const { scene } = useTheme();
  const finalColor = color || scene.wind;
  
  return (
  <group position={position} rotation={rotation}>
    {/* Speed text */}
    <Text
      characters="0123456789."
      color={finalColor}
      fontSize={fontSize * arrowSize}
      position={textPosition}
      font="fonts/Roboto-Bold.ttf"
      anchorX="center"
      anchorY="middle"
      fillOpacity={0.9}
    >
      {speed.toFixed(1)}
    </Text>

    {/* Arrow shape - Clean HUD triangle */}
    <mesh>
      <shapeGeometry 
        args={[
          new THREE.Shape([
            new THREE.Vector2(0, 0),
            new THREE.Vector2(0.4 * arrowSize, 0.3 * arrowSize),
            new THREE.Vector2(0, -0.6 * arrowSize),
            new THREE.Vector2(-0.4 * arrowSize, 0.3 * arrowSize),
            new THREE.Vector2(0, 0),
          ])
        ]} 
      />
      <meshBasicMaterial 
        color={finalColor} 
        side={THREE.DoubleSide} 
        transparent={true} 
        opacity={0.8}
      />
    </mesh>
  </group>
);
};

CurrentArrow.propTypes = {
  position: PropTypes.arrayOf(PropTypes.number),
  rotation: PropTypes.arrayOf(PropTypes.number),
  speed: PropTypes.number.isRequired,
  color: PropTypes.string,
  fontSize: PropTypes.number,
  textPosition: PropTypes.arrayOf(PropTypes.number),
  arrowSize: PropTypes.number
};

CurrentArrow.defaultProps = {
  position: [0, 0, 0],
  rotation: [0, 0, 0],
  color: null,
  fontSize: FONT_SIZE,
  textPosition: [0, 0.8, 0],
  arrowSize: 1
};

const Current3D = ({ outerRadius }) => {
  const skValues = useSignalKPaths(CURRENT_PATHS);
  const { scene } = useTheme();

  const current = skValues['environment.current'];
  const offBow = currentOffBow(current?.setTrue, boatHeading({
    headingTrue: skValues['navigation.headingTrue'],
    courseOverGroundTrue: skValues['navigation.courseOverGroundTrue'],
    speedOverGround: skValues['navigation.speedOverGround'],
  }));

  // Only render if we have a current and know which way the bow points
  if (!(current?.drift > 0) || offBow === null) {
    return null;
  }

  // On the side the current comes from, pointing at the boat, like the wind arrows
  const angle = Math.PI / 2 - offBow;
  const radius = outerRadius + CURRENT_OFFSET;

  return (
    <group>
      <CurrentArrow
        position={[radius * Math.cos(angle), 0, -radius * Math.sin(angle)]}
        rotation={[-Math.PI / 2, 0, -(Math.PI / 2 - angle)]}
        speed={convertSpeedUnit(current.drift)}
        color={scene.current}
        arrowSize={1.2}
      />
    </group>
  );
};

Current3D.propTypes = {
  outerRadius: PropTypes.number.isRequired
};

export default Current3D;