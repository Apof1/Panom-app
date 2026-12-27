-- Sunucu yalnızca şunları bilir: rastgele kimlikler, kapalı zarflar, saatler. Ad, yazı, çizim ve anahtar buraya hiç gelmez.
-- hash: telefonun anahtarının özeti, kendisi değil. push: Expo'nun bildirim adresi
CREATE TABLE device (hash TEXT PRIMARY KEY, pair TEXT NOT NULL, push TEXT, at INTEGER NOT NULL);
CREATE INDEX device_pair ON device (pair);
CREATE TABLE invite (id TEXT PRIMARY KEY, pair TEXT NOT NULL, body TEXT NOT NULL, until INTEGER NOT NULL);
-- Alınınca silinir
CREATE TABLE mail (id INTEGER PRIMARY KEY AUTOINCREMENT, dest TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL);
CREATE INDEX mail_dest ON mail (dest, id);
