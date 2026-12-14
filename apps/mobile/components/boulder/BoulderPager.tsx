import { useState, type ReactElement } from 'react';
import {
  FlatList,
  Platform,
  StyleSheet,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  indexOfBrowseItem,
  useBrowseStore,
  type BrowseItem,
} from '@/lib/boulders/browse';

// Pages du détail d'un bloc : une par bloc de la liste d'où l'on vient,
// gauche = suivant, droite = précédent.
//
// Défilement horizontal natif et non PanResponder : depuis iOS 26, le retour
// en arrière se fait d'un glissement n'importe où sur l'écran, et ce geste
// natif passe avant tout geste JS. Une ScrollView horizontale est arbitrée
// par iOS lui-même, avec le défilement vertical de la page et la bande des
// grades ressentis. Au premier bloc, glisser à droite revient à la liste.
export function BoulderPager({
  opened,
  renderPage,
}: {
  opened: BrowseItem;
  // `isActive` : la page au centre de l'écran. Le pager rend aussi ses deux
  // voisines ; seule la page active doit agir pour l'utilisateur (l'ampoule
  // n'allume que le bloc regardé).
  renderPage: (item: BrowseItem, isActive: boolean) => ReactElement;
}) {
  // Taille mesurée et non celle de la fenêtre : sur le web, l'app tient dans
  // une colonne plus étroite que la fenêtre. Sans hauteur, une page
  // horizontale n'a que la hauteur de son contenu, et la ScrollView du
  // détail ne défilerait plus.
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });

  // Liste figée à l'ouverture. Hors d'une liste (bloc absent de la liste
  // retenue), une seule page.
  const [pages] = useState(() => {
    const items = useBrowseStore.getState().items;
    const index = indexOfBrowseItem(items, opened);
    return index === -1 ? { items: [opened], index: 0 } : { items, index };
  });
  const [activeIndex, setActiveIndex] = useState(pages.index);

  // Page entière (pagingEnabled) : l'index se déduit du décalage, une fois
  // le défilement arrêté.
  function settle(event: NativeSyntheticEvent<NativeScrollEvent>) {
    setActiveIndex(Math.round(event.nativeEvent.contentOffset.x / width));
  }

  // Le web n'émet pas `onMomentumScrollEnd` : la page est arrêtée quand le
  // décalage tombe pile sur une page (le navigateur l'y aligne). Pendant le
  // glissement, la page active ne change pas : l'ampoule n'allume que le
  // bloc où l'on s'arrête.
  function settleOnWeb(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const offset = event.nativeEvent.contentOffset.x;
    if (Math.abs(offset - Math.round(offset / width) * width) < 1) {
      settle(event);
    }
  }

  return (
    <View
      style={styles.container}
      onLayout={(event) =>
        setSize({
          width: event.nativeEvent.layout.width,
          height: event.nativeEvent.layout.height,
        })
      }
    >
      {width > 0 && height > 0 ? (
        <FlatList
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          data={pages.items}
          keyExtractor={(item) => `${item.boulderId}@${item.angleDegrees}`}
          initialScrollIndex={pages.index}
          {...(Platform.OS === 'web'
            ? { onScroll: settleOnWeb, scrollEventThrottle: 16 }
            : { onMomentumScrollEnd: settle })}
          extraData={activeIndex}
          getItemLayout={(_, index) => ({
            length: width,
            offset: width * index,
            index,
          })}
          // Le bloc ouvert et ses deux voisins, chargés d'avance.
          windowSize={3}
          initialNumToRender={1}
          maxToRenderPerBatch={1}
          renderItem={({ item, index }) => (
            <View style={{ width, height }}>
              {renderPage(item, index === activeIndex)}
            </View>
          )}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
