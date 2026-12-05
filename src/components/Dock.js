import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BUS_COLORS, UI } from '../theme';

/** Boarding dock: buses that left the lot wait here for their passengers. */
export function Dock({ dock, capacity }) {
  return (
    <View style={styles.dock}>
      {dock.map((slot, i) => (
        <View key={i} style={[styles.slot, !slot && styles.slotEmpty]}>
          {slot ? (
            <View style={[styles.dockBus, { backgroundColor: BUS_COLORS[slot.color] }]}>
              <View style={styles.seats}>
                {Array.from({ length: capacity }).map((_, k) => (
                  <View key={k} style={[styles.seat, k < slot.filled && styles.seatFull]} />
                ))}
              </View>
            </View>
          ) : (
            <Text style={styles.slotText}>P</Text>
          )}
        </View>
      ))}
    </View>
  );
}

/** Passenger queue: the first one is at the left and boards first. */
export function Queue({ queue, visible = 12 }) {
  const shown = queue.slice(0, visible);
  return (
    <View style={styles.queue}>
      {shown.map((c, i) => (
        <View key={i} style={[styles.person, i === 0 && styles.personFirst]}>
          <View style={[styles.head, { backgroundColor: BUS_COLORS[c] }]} />
          <View style={[styles.body, { backgroundColor: BUS_COLORS[c] }]} />
        </View>
      ))}
      {queue.length > visible && <Text style={styles.more}>+{queue.length - visible}</Text>}
      {queue.length === 0 && <Text style={styles.more}>Tutti a bordo!</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  dock: { flexDirection: 'row', justifyContent: 'center', gap: 8, paddingVertical: 8 },
  slot: {
    width: 70,
    height: 42,
    borderRadius: 10,
    backgroundColor: UI.asphalt,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 3,
  },
  slotEmpty: { borderWidth: 2, borderStyle: 'dashed', borderColor: UI.asphaltLine },
  slotText: { color: UI.asphaltLine, fontWeight: '900', fontSize: 18 },
  dockBus: { flex: 1, alignSelf: 'stretch', borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  seats: { flexDirection: 'row', gap: 4 },
  seat: { width: 12, height: 12, borderRadius: 6, backgroundColor: 'rgba(0,0,0,0.25)' },
  seatFull: { backgroundColor: '#FFFFFF' },
  queue: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 12,
    paddingVertical: 6,
    minHeight: 46,
    gap: 4,
  },
  person: { alignItems: 'center' },
  personFirst: { transform: [{ scale: 1.2 }], marginRight: 4 },
  head: { width: 12, height: 12, borderRadius: 6, marginBottom: 2 },
  body: { width: 18, height: 16, borderTopLeftRadius: 9, borderTopRightRadius: 9 },
  more: { color: UI.textDim, fontWeight: '700', marginLeft: 6, alignSelf: 'center' },
});
