import { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '@/theme/tokens';

export function AvatarImage({
  name,
  uri,
  size,
  outlined = false,
  testID,
}: {
  name: string;
  uri: string | null;
  size: number;
  outlined?: boolean;
  testID?: string;
}) {
  const [hasError, setHasError] = useState(false);
  const initial = useMemo(() => name.trim().slice(0, 1).toUpperCase() || '?', [name]);
  const borderWidth = outlined ? 2 : 0;
  const imageSize = size - borderWidth * 4;

  useEffect(() => {
    setHasError(false);
  }, [uri]);

  return (
    <View
      style={[
        styles.container,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth,
          padding: outlined ? 3 : 0,
        },
      ]}
      testID={testID}
    >
      {uri && !hasError ? (
        <Image
          accessibilityLabel={`${name} profile photo`}
          cachePolicy="memory-disk"
          contentFit="cover"
          onError={() => setHasError(true)}
          recyclingKey={uri}
          source={{ uri }}
          style={{
            width: imageSize,
            height: imageSize,
            borderRadius: imageSize / 2,
          }}
          transition={120}
        />
      ) : (
        <View
          accessibilityLabel={`${name} profile fallback`}
          style={[
            styles.fallback,
            {
              width: imageSize,
              height: imageSize,
              borderRadius: imageSize / 2,
            },
          ]}
        >
          <Text style={[styles.initial, { fontSize: Math.max(12, size * 0.34) }]}>
            {initial}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    borderColor: colors.primary,
    backgroundColor: colors.primaryMuted,
    overflow: 'hidden',
  },
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primaryMuted,
  },
  initial: {
    color: colors.text,
    fontWeight: '800',
  },
});
