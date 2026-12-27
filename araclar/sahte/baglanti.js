// expo-linking yerine: telefonun açılışta yazdığı adres
export const gelen = { adres: null };
export const getLinkingURL = () => gelen.adres;
export const clearInitialURL = () => void (gelen.adres = null);
export const unwrapDevLaunchURL = url => url;
