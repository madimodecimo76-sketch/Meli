# Publicación automática de Argos Recomienda

Separado del publicador de Curiosidades de la Biblia (repositorio videos-cristiano): cada perfil tiene su propio
calendario, sus propias claves y su propio flujo de GitHub Actions.

- Calendario: `publicar/calendario.json`. Cada entrada: `id, red (instagram|facebook|tiktok|youtube), cuenta, cuando, video, texto, titulo?, portada?`.
- Lo publicado queda en `publicar/hecho.json` (nunca publica dos veces lo mismo).
- Corre cada hora en el minuto 55 (publica lo de los siguientes 10 min, así sale a la hora en punto) (`.github/workflows/publicar.yml`).
- Secretos del repositorio: `META_TOKEN` (página e Instagram de Argos) y `BUFFER_TOKEN` (Buffer de Argos: YouTube y TikTok).
- Para ver los ids de las cuentas: Actions → "Publicar en redes (Argos)" → Run workflow → modo `verificar`.
