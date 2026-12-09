import { useState } from 'react';
import { Image, StyleSheet, View, type DimensionValue } from 'react-native';
import { colors, radii, holds, boardDots } from '@/constants/theme';
import { config } from '@/lib/api/config';
import { Hold, HoldRole } from '@/lib/boulders/types';
import { BoardSize } from '@/lib/boardSizes/types';

// Diamètre de l'anneau d'une prise, en unités Kilter : un peu moins que
// l'écart entre deux prises voisines du set Bolt Ons (8 unités), pour
// entourer la prise sans mordre sur sa voisine. Converti en pixels selon la
// largeur affichée de la board, comme les images.
const RING_UNITS = 7;
// Épaisseur de l'anneau, en part de son diamètre.
const RING_STROKE_RATIO = 0.14;
// Repli sans image (pas encore téléchargée côté API) : un point par prise.
const DOT_SIZE = 4;

// Rôle backend (START/HAND/FOOT/FINISH) -> couleur du theme (start/hands/feet/finish).
// Map EXPLICITE : les noms ne correspondent pas (HAND != hands), pas de toLowerCase.
const HOLD_COLOR: Record<HoldRole, string> = {
  START: holds.start,
  HAND: holds.hands,
  FOOT: holds.feet,
  FINISH: holds.finish,
};

type Frame = Pick<
  BoardSize,
  'edgeLeft' | 'edgeRight' | 'edgeBottom' | 'edgeTop'
>;

// Position en % dans le cadre de la taille, en coordonnées Kilter.
// - x : de gauche à droite depuis edgeLeft.
// - y : INVERSÉ (y croît vers le haut, mais top=0 est en haut) -> depuis edgeTop.
function toPosition(
  frame: Frame,
  x: number,
  y: number,
): {
  left: DimensionValue;
  top: DimensionValue;
} {
  const width = frame.edgeRight - frame.edgeLeft;
  const height = frame.edgeTop - frame.edgeBottom;
  return {
    left: `${((x - frame.edgeLeft) / width) * 100}%`,
    top: `${((frame.edgeTop - y) / height) * 100}%`,
  };
}

/**
 * La board : les images des sets (formes réelles des prises, comme dans l'app
 * Kilter), et un anneau coloré par rôle autour des prises du bloc.
 *
 * Les images couvrent exactement le cadre de la taille (vérifié le 2026-12-07
 * sur la 12 x 12 : 1080 x 1170 px pour 144 x 156 unités) : les prises se
 * placent par leurs coordonnées, avec le même calcul que sans image.
 *
 * `size` absent tant que la taille se charge : le fond seul, sans prises.
 */
export function BoardLED({
  size,
  holds: boulderHolds,
}: {
  size: BoardSize | undefined;
  holds: Hold[];
}) {
  // Largeur affichée, pour convertir le diamètre de l'anneau en pixels.
  const [width, setWidth] = useState<number>();

  if (!size) {
    return <View style={styles.board} />;
  }

  const frameWidth = size.edgeRight - size.edgeLeft;
  const aspectRatio = frameWidth / (size.edgeTop - size.edgeBottom);
  const ring = width ? (width * RING_UNITS) / frameWidth : 0;

  return (
    <View
      style={[styles.board, { aspectRatio }]}
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
    >
      {size.images.length > 0
        ? // Les sets ne se chevauchent pas : l'ordre des images est libre.
          size.images.map((image) => (
            <Image
              key={image.set}
              source={{ uri: `${config.API_URL}${image.url}` }}
              style={StyleSheet.absoluteFill}
              resizeMode="stretch"
            />
          ))
        : size.holds.map((h) => (
            <View key={h.id} style={[styles.dot, toPosition(size, h.x, h.y)]} />
          ))}

      {/* Prises du bloc : anneaux colorés par rôle, par-dessus. Rendus une
          fois la largeur connue, pour être à la bonne taille d'emblée. */}
      {ring > 0 &&
        boulderHolds.map((h) => (
          <View
            key={h.holdCode}
            style={[
              styles.ring,
              toPosition(size, h.x, h.y),
              {
                width: ring,
                height: ring,
                // Recentre l'anneau sur sa coordonnée (left/top placent le
                // coin, pas le centre).
                marginLeft: -ring / 2,
                marginTop: -ring / 2,
                borderWidth: Math.max(2, ring * RING_STROKE_RATIO),
                borderColor: HOLD_COLOR[h.role],
              },
            ]}
          />
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: {
    width: '100%',
    aspectRatio: 1, // remplacé par le ratio du cadre une fois la taille chargée
    backgroundColor: colors.ink,
    borderRadius: radii.lg,
    overflow: 'hidden',
    position: 'relative',
  },
  dot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: radii.full,
    backgroundColor: boardDots,
    marginLeft: -DOT_SIZE / 2,
    marginTop: -DOT_SIZE / 2,
  },
  ring: {
    position: 'absolute',
    borderRadius: radii.full,
  },
});
