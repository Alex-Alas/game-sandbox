-- Un guardado por persona. De itch.io solo se conserva el número de usuario: ni nombre ni correo.
CREATE TABLE IF NOT EXISTS guardado (
  usuario INTEGER PRIMARY KEY,
  datos TEXT NOT NULL,
  rev INTEGER NOT NULL,
  cuando INTEGER NOT NULL
);
