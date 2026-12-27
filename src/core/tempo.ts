import type { Media } from '../../modules/panom-yerel';
import { paceOf, songOf } from './panels';
import { readState, update } from './store';
import { send } from './weather';

/** Çalan şarkının temposunu bir kez sorar. Spotify bunu yeni uygulamalara vermiyor, ReccoBeats şarkının Spotify kimliğiyle verir. Dalga değişecekse true */
export async function syncTempo(m: Media | null | undefined): Promise<boolean> {
  const s = await readState();
  const uri = songOf(s, m);
  const id = uri.match(/^spotify:track:(\w+)$/)?.[1];
  if (!id || uri in s.tempo) return false;
  const r = await send(`https://api.reccobeats.com/v1/audio-features?ids=${id}`);
  if (!r.ok) return false;
  const bpm = Math.round(((await r.json()) as { content?: { tempo?: number }[] }).content?.[0]?.tempo ?? 0);
  // Bilinmeyen şarkı da yazılır: her çizimde yeniden sorulmasın. Son altmış şarkı yeter
  await update(x => ({ ...x, tempo: Object.fromEntries([...Object.entries(x.tempo).filter(([k]) => k !== uri), [uri, bpm] as const].slice(-60)) }));
  return paceOf(bpm) !== paceOf(undefined);
}
