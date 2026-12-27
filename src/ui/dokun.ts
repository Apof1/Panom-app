import { useIsFocused } from 'expo-router';
import { useEffect, useRef } from 'react';
import type { ViewInstance } from 'react-native';

import Panom from '../../modules/panom-yerel';

/** Parmağın altında küçük titreşim. Yalnızca dokunuşun kendisinde: kaydırırken, karede ya da kendiliğinden asla */
export const feel = (kind: 'sec' | 'onay' | 'uyari' | 'tut' | 'yakala') => Panom?.tick?.(kind);

/** Verilen parçanın boyunca ekranın kenarından başlayan çizgi ya da sürükleme geri hareketi sayılmaz. Telefon dinlemeyebilir: yarım işi olan ekran yine de sorar */
export function useEdges(on = true) {
  const area = useRef<ViewInstance>(null);
  // Öne başka sekme gelince çizim arkada açık durur: orada geri hareketi çalışsın
  const held = useIsFocused() && on;
  useEffect(() => {
    if (!held) return;
    area.current?.measureInWindow((_x, y, _w, h) => Panom?.holdEdges?.(y, y + h));
    return () => Panom?.holdEdges?.(0, 0);
  }, [held]);
  return area;
}
