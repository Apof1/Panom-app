import { usePathname } from 'expo-router';
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C, Pill, s } from './kit';
import { Rise, Tap } from './motion';
import { useUnsaved } from './tazele';

/**
 * Uygulamanın kendi sorusu: alttan açılan küçük cam kutu. Android'in gri penceresi yalnız izinler içindir.
 * Geri hareketi ve boşluğa dokunmak "Vazgeç"tir. Aynı anda gelen sorular sıraya girer; sayfa değişirse hepsi vazgeçilmiş sayılır:
 * sorduğu şey ekranda değilken kimse "evet" demesin. Ekran yokken (widget arkada çalışırken) sorulan soru da vazgeçilmiştir.
 */
type Question = { title: string; line?: string; /** Dolu düğmenin yazısı */ yes: string; /** Geri alınamayan iş: düğme uyarı rengindedir */ late?: boolean; /** Yalnız haber: "Vazgeç" yoktur */ only?: boolean; /** Sessiz üçüncü yol: soru vazgeçilmiş kapanır, ardından bu çalışır */ also?: { text: string; run: () => void } };
type Waiting = Question & { done: (ok: boolean) => void };

let queue: Waiting[] = [];
let hosts = 0;
const watchers = new Set<() => void>();
const set = (next: Waiting[]) => {
  queue = next;
  watchers.forEach(tell => tell());
};
const same = (a: Question, b: Question) => a.title === b.title && a.line === b.line;

/** Evet denirse true. Aynı soru zaten ekrandaysa ikincisi vazgeçilmiş döner: çift dokunuş iki kez sormaz */
export const ask = (q: Question): Promise<boolean> =>
  new Promise(done => {
    if (!hosts || queue.some(x => same(x, q))) return done(false);
    set([...queue, { ...q, done }]);
  });
export const asking = (): boolean => queue.length > 0;
/** Ekrandaki sorular cevaplanınca; soru yoksa hemen */
export const answered = (): Promise<void> =>
  new Promise(done => {
    const look = () => {
      if (queue.length) return;
      watchers.delete(look);
      done();
    };
    watchers.add(look);
    look();
  });
/** Soru değil haber: tek düğmesi vardır */
export const tell = (title: string, line?: string): Promise<void> => ask({ title, line, yes: 'Tamam', only: true }).then(() => undefined);
const answer = (ok: boolean) => {
  const [first, ...rest] = queue;
  if (!first) return;
  set(rest);
  first.done(ok);
};
const dropAll = () => {
  const all = queue;
  if (!all.length) return;
  set([]);
  all.forEach(x => x.done(false));
};

/** Alttan açılan cam kutunun kendisi: boşluğa ve geri tuşuna basınca kapanır, ekran okuyucu içinde kalır */
export function Sheet({ onClose, label, children }: { onClose: () => void; /** Ekran okuyucuya kutunun adı */ label: string; children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  // Pencerenin boyu açıkça verilir: kutu her yerde alta oturur, enine taşmaz
  const { width, height } = useWindowDimensions();
  // İçinde yazılmakta olan olabilir
  useUnsaved(true);
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={{ width, height, justifyContent: 'flex-end' }}>
        <Tap style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.55)' }]} onPress={onClose} accessibilityLabel="Vazgeç" />
        <Rise style={{ backgroundColor: C.sheet, backgroundImage: C.glass, boxShadow: `inset 0 1px 0 ${C.ink}4D`, borderTopLeftRadius: 32, borderTopRightRadius: 32, maxHeight: height * 0.86 }}>
          <View accessibilityViewIsModal aria-modal accessibilityLabel={label} style={{ padding: 22, paddingBottom: bottom + 18, gap: 14 }}>
            {children}
          </View>
        </Rise>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Soruları gösteren tek yer; kökte bir kez durur (_layout.tsx) */
export function Asker() {
  const first = useSyncExternalStore(
    tell => {
      watchers.add(tell);
      return () => void watchers.delete(tell);
    },
    () => queue[0],
  );
  useEffect(() => {
    hosts++;
    return () => {
      hosts--;
      dropAll();
    };
  }, []);
  // Altındaki sayfa değişti: sorulan şey artık ekranda olmayabilir
  const page = usePathname();
  useEffect(() => dropAll, [page]);
  if (!first) return null;
  return (
    <Sheet key={first.title + (first.line ?? '')} onClose={() => answer(false)} label={first.title}>
      <View style={{ gap: 6 }} accessibilityLiveRegion="polite">
        <Text style={[s.h2, { fontSize: 18, lineHeight: 24 }]} accessibilityRole="header">{first.title}</Text>
        {first.line ? <Text style={s.soft}>{first.line}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }}>
        {first.also ? (
          <Tap onPress={() => { const { run } = first.also!; answer(false); run(); }} accessibilityRole="button" hitSlop={8} style={{ marginRight: 'auto', minHeight: 44, justifyContent: 'center' }}>
            <Text style={[s.strong, { color: C.soft, textDecorationLine: 'underline' }]}>{first.also.text}</Text>
          </Tap>
        ) : null}
        {first.only ? null : <Pill text="Vazgeç" onPress={() => answer(false)} />}
        {first.late ? (
          <Tap onPress={() => answer(true)} accessibilityRole="button" style={[s.pill, { backgroundColor: C.late }]}>
            <Text style={[s.pillText, { color: '#3A1A12' }]}>{first.yes}</Text>
          </Tap>
        ) : (
          <Pill text={first.yes} strong onPress={() => answer(true)} />
        )}
      </View>
    </Sheet>
  );
}
