import React from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Skeleton } from '../SkeletonBase';
import { RADIUS, SPACING } from '../../../theme/cafeTheme';

export const SettingsSkeleton: React.FC = () => {
  return (
    <Skeleton.Container>
      {/* Category Tabs */}
      <View style={styles.tabsRow}>
        {[85, 95, 90, 80, 85].map((w, idx) => (
          <Skeleton.Badge key={idx} width={w} height={32} />
        ))}
      </View>

      {/* Settings Form Mockup */}
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Skeleton.Card style={{ padding: 16, gap: 16 }}>
          <Skeleton.Box width={150} height={18} />

          {/* Form input fields */}
          {[1, 2, 3, 4].map((i) => (
            <View key={i} style={{ gap: 6 }}>
              <Skeleton.Box width={110} height={13} />
              <Skeleton.Box width="100%" height={44} borderRadius={RADIUS.md} />
            </View>
          ))}

          {/* Toggle Switches Mockup */}
          {[1, 2].map((i) => (
            <View key={i} style={styles.toggleRow}>
              <View style={{ gap: 4 }}>
                <Skeleton.Box width={140} height={14} />
                <Skeleton.Box width={190} height={11} />
              </View>
              <Skeleton.Badge width={46} height={26} />
            </View>
          ))}
        </Skeleton.Card>
      </ScrollView>
    </Skeleton.Container>
  );
};

const styles = StyleSheet.create({
  tabsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: 36,
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
  },
});
