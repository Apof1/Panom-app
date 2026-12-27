import { router } from 'expo-router';
import { useEffect } from 'react';

/** Olmayan bir adres, örneğin eski bir widget'tan gelen: yönlendiricinin İngilizce hata sayfası yerine Bugün açılır */
export default function Missing() {
  useEffect(() => router.dismissTo('/'), []);
  return null;
}
