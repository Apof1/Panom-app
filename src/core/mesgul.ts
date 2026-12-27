/** Şu an süren widget işleri (Android'in uygulamaya yaptırdığı çizim ve dokunuşlar) */
let open = 0;
export async function busyWith<T>(job: () => Promise<T>): Promise<T> {
  open++;
  try {
    return await job();
  } finally {
    open--;
  }
}
/** Süren iş kalmayınca true, beş saniyede kalmazsa false. Biten işin haberi Android'e biraz sonra varır */
export async function whenFree(): Promise<boolean> {
  let quiet = 0;
  for (let i = 0; quiet < 3 && i < 50; i++) {
    quiet = open ? 0 : quiet + 1;
    await new Promise(done => setTimeout(done, 100));
  }
  return quiet === 3;
}
