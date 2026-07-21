import { useEffect, useMemo, useState } from 'react';
import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';
import type { FeedPost } from '@/api/posts';
import { colors, spacing } from '@/theme/tokens';

const DEFAULT_ASPECT_RATIO = 4 / 3;

export function PostMedia({
  image,
  authorName,
}: {
  image: NonNullable<FeedPost['image']>;
  authorName: string;
}) {
  const [hasError, setHasError] = useState(false);
  const aspectRatio = useMemo(() => {
    if (!image.width || !image.height) {
      return DEFAULT_ASPECT_RATIO;
    }

    const ratio = image.width / image.height;
    return Math.min(1.8, Math.max(0.8, ratio));
  }, [image.height, image.width]);

  useEffect(() => {
    setHasError(false);
  }, [image.url]);

  return (
    <View style={[styles.container, { aspectRatio }]} testID="post-media-container">
      {!hasError ? (
        <Image
          accessibilityLabel={`Property image posted by ${authorName}`}
          cachePolicy="memory-disk"
          contentFit="cover"
          onError={() => setHasError(true)}
          placeholder={image.placeholder ? { blurhash: image.placeholder } : undefined}
          recyclingKey={image.url}
          source={{ uri: image.url }}
          style={StyleSheet.absoluteFill}
          transition={160}
        />
      ) : (
        <View accessibilityLabel="Property image unavailable" style={styles.fallback}>
          <Text style={styles.fallbackTitle}>Image unavailable</Text>
          <Text style={styles.fallbackMessage}>Pull to refresh or try again later.</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.md,
    width: '100%',
    overflow: 'hidden',
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  fallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
  },
  fallbackTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '700',
  },
  fallbackMessage: {
    marginTop: spacing.xs,
    color: colors.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
});
