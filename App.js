import React, { useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  TouchableOpacity, 
  SafeAreaView,
  ScrollView,
  Alert,
  Modal
} from 'react-native';
import { StatusBar } from 'expo-status-bar';

const COLORS = {
  blue: '#2196F3',
  red: '#F44336',
  green: '#4CAF50',
  yellow: '#FFC107',
  purple: '#9C27B0',
  orange: '#FF9800',
};

export default function App() {
  const [screen, setScreen] = useState('home');
  const [hasNoAds, setHasNoAds] = useState(false);
  const [showSubModal, setShowSubModal] = useState(false);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      {screen === 'home' ? (
        <HomeScreen 
          onPlay={() => setScreen('game')} 
          onRemoveAds={() => setShowSubModal(true)}
          hasNoAds={hasNoAds}
        />
      ) : (
        <GameScreen 
          onBack={() => setScreen('home')} 
          hasNoAds={hasNoAds}
        />
      )}

      <Modal visible={showSubModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Remove Ads</Text>
            <Text style={styles.modalSubtitle}>Play without interruptions</Text>
            
            <TouchableOpacity 
              style={styles.subButton}
              onPress={() => { setHasNoAds(true); setShowSubModal(false); }}
            >
              <Text style={styles.subButtonText}>Weekly - €1.99</Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.subButton, styles.subButtonPrimary]}
              onPress={() => { setHasNoAds(true); setShowSubModal(false); }}
            >
              <Text style={styles.subButtonText}>Monthly - €4.99</Text>
            </TouchableOpacity>
            
            <TouchableOpacity onPress={() => setShowSubModal(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function HomeScreen({ onPlay, onRemoveAds, hasNoAds }) {
  return (
    <View style={styles.homeContainer}>
      <Text style={styles.title}>BUS TRAFFIC\nPUZZLE</Text>
      
      <View style={styles.busIllustration}>
        <Text style={styles.busEmoji}>🚌</Text>
      </View>

      <TouchableOpacity style={styles.playButton} onPress={onPlay}>
        <Text style={styles.playButtonText}>PLAY</Text>
      </TouchableOpacity>

      {!hasNoAds && (
        <TouchableOpacity style={styles.removeAdsButton} onPress={onRemoveAds}>
          <Text style={styles.removeAdsText}>Remove Ads</Text>
        </TouchableOpacity>
      )}

      {!hasNoAds && (
        <View style={styles.nativeAd}>
          <Text style={styles.adLabel}>Ad</Text>
          <Text style={styles.adText}>Native Ad Placeholder</Text>
        </View>
      )}
    </View>
  );
}

function GameScreen({ onBack, hasNoAds }) {
  const [level, setLevel] = useState(1);
  const [movesLeft, setMovesLeft] = useState(6);
  const [coins, setCoins] = useState(100);
  const [passengers, setPassengers] = useState(['blue', 'red', 'green', 'blue']);
  const [buses, setBuses] = useState([
    { id: 1, color: 'blue', x: 0, y: 1, direction: 'up', exited: false },
    { id: 2, color: 'red', x: 1, y: 2, direction: 'right', exited: false },
    { id: 3, color: 'green', x: 2, y: 0, direction: 'left', exited: false },
  ]);

  const gridSize = 3;

  const onBusPress = (bus) => {
    if (bus.exited || movesLeft <= 0) return;

    setBuses(prev => prev.map(b => 
      b.id === bus.id ? { ...b, exited: true } : b
    ));
    setMovesLeft(prev => prev - 1);
    setPassengers(prev => prev.filter(p => p !== bus.color));

    const remaining = buses.filter(b => b.id !== bus.id && !b.exited);
    if (remaining.length === 0) {
      setTimeout(() => {
        if (!hasNoAds) {
          Alert.alert('Interstitial Ad', 'Ad would show here');
        }
        Alert.alert('Level Complete!', `Level ${level} cleared`, [
          { text: 'Next', onPress: () => {
            setLevel(l => l + 1);
            setMovesLeft(6);
            setPassengers(['blue', 'red', 'green']);
            setBuses([
              { id: 1, color: 'blue', x: 0, y: 0, direction: 'up', exited: false },
              { id: 2, color: 'red', x: 1, y: 1, direction: 'right', exited: false },
            ]);
          }}
        ]);
      }, 300);
    }
  };

  const watchRewarded = () => {
    if (hasNoAds) {
      setMovesLeft(m => m + 3);
      return;
    }
    Alert.alert('Rewarded Ad', 'Watch ad for +3 moves?', [
      { text: 'Cancel' },
      { text: 'Watch', onPress: () => setMovesLeft(m => m + 3) }
    ]);
  };

  const renderGrid = () => {
    const cells = [];
    for (let y = 0; y < gridSize; y++) {
      for (let x = 0; x < gridSize; x++) {
        const bus = buses.find(b => !b.exited && b.x === x && b.y === y);
        cells.push(
          <TouchableOpacity
            key={`${x}-${y}`}
            style={[
              styles.cell,
              bus && { backgroundColor: COLORS[bus.color] || '#999' }
            ]}
            onPress={() => bus && onBusPress(bus)}
            activeOpacity={bus ? 0.7 : 1}
          >
            {bus && (
              <Text style={styles.arrow}>
                {bus.direction === 'up' ? '↑' : 
                 bus.direction === 'down' ? '↓' : 
                 bus.direction === 'left' ? '←' : '→'}
              </Text>
            )}
          </TouchableOpacity>
        );
      }
    }
    return cells;
  };

  return (
    <View style={styles.gameContainer}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={onBack}>
          <Text style={styles.backButton}>←</Text>
        </TouchableOpacity>
        <View style={styles.levelBadge}>
          <Text style={styles.levelText}>LEVEL {level}</Text>
        </View>
        <View style={styles.coinsBadge}>
          <Text>🪙 {coins}</Text>
        </View>
        <Text style={styles.movesText}>Moves: {movesLeft}</Text>
      </View>

      <ScrollView horizontal style={styles.passengerRow} showsHorizontalScrollIndicator={false}>
        {passengers.map((p, i) => (
          <View key={i} style={[styles.passenger, { backgroundColor: COLORS[p] }]}>
            <Text style={styles.passengerText}>{p[0].toUpperCase()}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={styles.grid}>
        {renderGrid()}
      </View>

      {!hasNoAds && (
        <TouchableOpacity style={styles.rewardedButton} onPress={watchRewarded}>
          <Text style={styles.rewardedText}>▶ Watch Ad  +3 Moves</Text>
        </TouchableOpacity>
      )}

      <View style={styles.powerUps}>
        <View style={styles.powerUp}><Text>🧲</Text><Text style={styles.powerLabel}>MAGNET</Text></View>
        <View style={styles.powerUp}><Text>💡</Text><Text style={styles.powerLabel}>HINT</Text></View>
        <View style={styles.powerUp}><Text>↩️</Text><Text style={styles.powerLabel}>UNDO</Text></View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  homeContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  title: { fontSize: 36, fontWeight: 'bold', textAlign: 'center', color: '#333', marginBottom: 20 },
  busIllustration: { marginVertical: 30 },
  busEmoji: { fontSize: 80 },
  playButton: { 
    backgroundColor: '#4CAF50', 
    paddingHorizontal: 60, 
    paddingVertical: 18, 
    borderRadius: 30,
    marginBottom: 16
  },
  playButtonText: { color: '#fff', fontSize: 24, fontWeight: 'bold' },
  removeAdsButton: { 
    borderWidth: 1, 
    borderColor: '#999', 
    paddingHorizontal: 24, 
    paddingVertical: 10, 
    borderRadius: 20 
  },
  removeAdsText: { color: '#666' },
  nativeAd: { 
    position: 'absolute', 
    bottom: 20, 
    left: 20, 
    right: 20, 
    backgroundColor: '#fff', 
    padding: 16, 
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ddd'
  },
  adLabel: { fontSize: 10, color: '#999' },
  adText: { color: '#666', marginTop: 4 },
  
  gameContainer: { flex: 1, backgroundColor: '#fff' },
  topBar: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
    padding: 12,
    paddingTop: 8
  },
  backButton: { fontSize: 28, padding: 4 },
  levelBadge: { backgroundColor: '#9C27B0', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16 },
  levelText: { color: '#fff', fontWeight: 'bold' },
  coinsBadge: { backgroundColor: '#FFC107', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  movesText: { fontWeight: 'bold' },
  
  passengerRow: { maxHeight: 70, backgroundColor: '#E3F2FD', paddingVertical: 8 },
  passenger: { 
    width: 44, 
    height: 44, 
    borderRadius: 22, 
    marginHorizontal: 6, 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  passengerText: { color: '#fff', fontWeight: 'bold' },
  
  grid: { 
    flex: 1, 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    padding: 16,
    justifyContent: 'center',
    alignContent: 'center'
  },
  cell: { 
    width: 90, 
    height: 90, 
    margin: 6, 
    backgroundColor: '#E0E0E0', 
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center'
  },
  arrow: { fontSize: 32, color: '#fff', fontWeight: 'bold' },
  
  rewardedButton: { 
    backgroundColor: '#FF9800', 
    marginHorizontal: 16, 
    padding: 14, 
    borderRadius: 12,
    alignItems: 'center'
  },
  rewardedText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  
  powerUps: { 
    flexDirection: 'row', 
    justifyContent: 'space-evenly', 
    padding: 16 
  },
  powerUp: { alignItems: 'center' },
  powerLabel: { fontSize: 11, marginTop: 4, fontWeight: '600' },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', padding: 24, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', textAlign: 'center' },
  modalSubtitle: { textAlign: 'center', color: '#666', marginBottom: 20 },
  subButton: { 
    backgroundColor: '#E0E0E0', 
    padding: 16, 
    borderRadius: 12, 
    marginBottom: 10,
    alignItems: 'center'
  },
  subButtonPrimary: { backgroundColor: '#4CAF50' },
  subButtonText: { fontWeight: 'bold', fontSize: 16 },
  cancelText: { textAlign: 'center', color: '#999', marginTop: 10 }
});
