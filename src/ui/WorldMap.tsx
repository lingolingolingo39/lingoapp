import { View } from 'react-native';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';

import type { Batch } from '../core/batches';
import { project } from '../core/mapProjection';
import { useTheme } from './theme';
import { MAP } from './worldMapData';

interface Props {
  batches: Batch[];
  selectedId: number | null;
  onSelect: (id: number) => void;
}

/** Europe-and-Asia map with one tappable numbered pin per language set. */
export function WorldMap({ batches, selectedId, onSelect }: Props) {
  const t = useTheme();
  return (
    <View style={{ width: '100%', aspectRatio: MAP.width / MAP.height }}>
      <Svg width="100%" height="100%" viewBox={`0 0 ${MAP.width} ${MAP.height}`}>
        <Path d={MAP.path} fill={t.land} stroke={t.landEdge} strokeWidth={1} />
        {batches.map((b) => {
          const { x, y } = project(MAP, b.pin.lon, b.pin.lat);
          const selected = b.id === selectedId;
          return (
            <G
              key={b.id}
              onPress={() => onSelect(b.id)}
              accessibilityLabel={`Set ${b.id}: ${b.name}`}
              opacity={b.available || selected ? 1 : 0.85}
            >
              {/* big invisible circle = comfortable tap target on a phone */}
              <Circle cx={x} cy={y} r={38} fill="transparent" />
              {selected && <Circle cx={x} cy={y} r={40} fill={b.color} opacity={0.25} />}
              <Circle cx={x} cy={y} r={26} fill={b.color} stroke="#ffffff" strokeWidth={5} />
              <SvgText
                x={x}
                y={y + 11}
                fontSize={32}
                fontWeight="700"
                fill="#ffffff"
                textAnchor="middle"
              >
                {b.id}
              </SvgText>
            </G>
          );
        })}
      </Svg>
    </View>
  );
}
