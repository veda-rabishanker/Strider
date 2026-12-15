import { router } from 'expo-router';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/icon';
import { ActionButton, Body, BottomTabs, Heading, Screen } from '@/components/strider-ui';
import { colors, radii, spacing, type } from '@/constants/strider-theme';
import {
  distanceShort,
  distanceSpoken,
  obstacleDetail,
  obstacleSpoken,
  obstacleTitle,
} from '@/lib/obstacle-map/format';
import { getCurrentLocation, type LoadState, obstacleMap, useFocusedLoad } from '@/lib/obstacle-map/hooks';
import { distanceM } from '@/lib/obstacle-map/rules';
import type { MappedObstacle } from '@/lib/obstacle-map/types';

type Alert = {
  id: string;
  icon: IconName;
  title: string;
  detail: string;
  accessibilityLabel: string;
};

/** "Near me" covers about half a mile. */
const NEAR_RADIUS_M = 800;

/** Design icons per obstacle kind. */
const KIND_ICON: Record<MappedObstacle['kind'], IconName> = {
  overhead: 'overhead',
  pole: 'alert',
  barrier: 'cone',
  construction: 'cone',
  'blocked-sidewalk': 'ban',
  surface: 'curb',
  other: 'alert',
};

function toAlert(o: MappedObstacle, nowMs: number, extraShort: string[], extraSpoken: string[]): Alert {
  return {
    id: o.id,
    icon: KIND_ICON[o.kind],
    title: obstacleTitle(o),
    detail: obstacleDetail(o, nowMs, extraShort),
    accessibilityLabel: obstacleSpoken(o, nowMs, extraSpoken),
  };
}

async function loadNearby(): Promise<LoadState<Alert[]>> {
  const here = await getCurrentLocation();
  if (!here) return { kind: 'no-location' };
  const obstacles = await obstacleMap.obstaclesNear(here.location, NEAR_RADIUS_M);
  const nowMs = Date.now();
  return {
    kind: 'ready',
    data: obstacles.map((o) => {
      // Without a street name, say how far away it is instead.
      const away = o.place ? [] : [distanceM(here.location, o.location)];
      return toAlert(
        o,
        nowMs,
        away.map((m) => `${distanceShort(m)} away`),
        away.map((m) => `${distanceSpoken(m)} away`),
      );
    }),
  };
}

function plural(n: number, word: string) {
  return `${n} ${word}${n === 1 ? '' : 's'}`;
}

function summaryFor(state: LoadState<Alert[]>) {
  const caption = 'Found by Strider cameras near your location';
  switch (state.kind) {
    case 'loading':
      return { heading: 'Checking for alerts', caption, announcement: 'Still checking for alerts.' };
    case 'no-location':
      return {
        heading: 'Location is off',
        caption: 'Allow location for Strider to see alerts near you.',
        announcement: 'Location is off. Allow location for Strider to see alerts near you.',
      };
    case 'error':
      return {
        heading: 'Alerts unavailable',
        caption: 'Could not reach the community map. Check your connection.',
        announcement: 'Alerts unavailable. Could not reach the community map.',
      };
    case 'ready': {
      const n = state.data.length;
      const heading = n === 0 ? 'No alerts near you' : `${plural(n, 'alert')} near you`;
      const announcement =
        n === 0 ? 'No alerts near you.' : `${plural(n, 'alert')}. ${state.data.map((a) => a.accessibilityLabel).join(' ')}`;
      return { heading, caption, announcement };
    }
  }
}

export default function CommunityScreen() {
  const { state } = useFocusedLoad(loadNearby, []);
  const current = summaryFor(state);
  const alerts = state.kind === 'ready' ? state.data : [];

  return (
    <Screen bottomInset={20}>
      <View style={styles.titleBlock}>
        <Heading style={styles.heading}>Route Alerts</Heading>
        <Body>Alerts from Strider cameras</Body>
      </View>

      <View style={styles.summaryCard}>
        <Heading style={styles.summaryHeading}>{current.heading}</Heading>
        <Body style={styles.summaryCaption}>{current.caption}</Body>
        <ActionButton
          label="Read alerts aloud"
          accessibilityHint="Reads the alerts in this list."
          icon={<Icon name="volume" size={22} color={colors.ink} />}
          onPress={() => AccessibilityInfo.announceForAccessibility(current.announcement)}
          style={styles.readButton}
        />
      </View>

      {alerts.map((alert) => (
        <View
          key={alert.id}
          accessible
          accessibilityLabel={alert.accessibilityLabel}
          style={styles.alertRow}>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.iconBox}>
            <Icon name={alert.icon} size={24} color={colors.primary} />
          </View>
          <View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            style={styles.alertCopy}>
            <Text allowFontScaling style={styles.alertTitle}>
              {alert.title}
            </Text>
            <Text allowFontScaling style={styles.alertDetail}>
              {alert.detail}
            </Text>
          </View>
        </View>
      ))}

      {__DEV__ ? (
        <ActionButton
          label="Report an obstacle (dev)"
          tone="outline"
          accessibilityHint="Developer tool. Files a manual report at your current location."
          onPress={() => router.push('/report-obstacle' as never)}
        />
      ) : null}

      <View style={styles.flexSpacer} />
      <BottomTabs selected="community" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  titleBlock: { gap: 4, marginTop: spacing.sm },
  heading: { fontSize: type.display, lineHeight: 42, fontWeight: '800' },
  summaryCard: {
    gap: spacing.sm,
    padding: 18,
    backgroundColor: colors.card,
    borderColor: colors.primary,
    borderWidth: 2,
    borderRadius: radii.md,
  },
  summaryHeading: { fontSize: type.title, lineHeight: 34, fontWeight: '800' },
  summaryCaption: { fontSize: type.caption, lineHeight: 22 },
  readButton: { borderRadius: radii.pill, marginTop: 2 },
  alertRow: {
    minHeight: 88,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 14,
    backgroundColor: colors.card,
    borderColor: colors.primary,
    borderWidth: 2,
    borderRadius: radii.md,
  },
  iconBox: {
    width: 48,
    height: 48,
    borderRadius: radii.sm,
    backgroundColor: colors.logoInner,
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertCopy: { flex: 1, gap: 2 },
  alertTitle: { color: colors.text, fontSize: 20, lineHeight: 25, fontWeight: '800' },
  alertDetail: { color: colors.textSecondary, fontSize: type.caption, lineHeight: 22 },
  flexSpacer: { flexGrow: 1, minHeight: spacing.xs },
});
