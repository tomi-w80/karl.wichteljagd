# Wichteljagd auf dem eigenen Server (Docker)

Ziel: Die App läuft unter **https://wichteljagd.karl-warnecke.de** und aktualisiert sich selbst.

```
Änderung auf main ──► GitHub Actions: Tests + Image bauen ──► ghcr.io/tomi-w80/karl.wichteljagd:latest
                                                                   │
Server: Watchtower prüft alle 5 Minuten ◄──────────────────────────┘
        └─► startet den Container mit dem neuen Image neu
Handy:  nächster Start der App mit Internet lädt die neue Version
```

Aufbau:

```
Internet ──► nginx (HTTPS, wichteljagd.karl-warnecke.de) ──► 192.168.0.13:8090 ──► Container wichteljagd (8088)
```

Die Compose-Datei ist darauf voreingestellt: Der Container lauscht auf **192.168.0.13:8090**, eine `.env` ist
nicht nötig. Containernamen (`wichteljagd`, `wichteljagd-watchtower`) und Port unterscheiden sich vom
Lebenssimulator (8088), beide laufen nebeneinander.

## Einmalige Einrichtung

### 1. DNS
Beim Domain-Anbieter einen **A-Record** (und ggf. AAAA für IPv6) anlegen:
`wichteljagd.karl-warnecke.de` → öffentliche IP-Adresse, die auf den nginx weiterleitet.

### 2. Image freigeben
Das Image `ghcr.io/tomi-w80/karl.wichteljagd` ist nach dem ersten Bau privat. In GitHub unter
*Packages → karl.wichteljagd → Package settings → Change visibility* auf **Public** stellen.
(Alternativ auf dem Server `docker login ghcr.io` ausführen und in der Compose-Datei die Zeile mit
`config.json` bei Watchtower einkommentieren.)

### 3. Container auf 192.168.0.13 starten
Docker Engine mit Compose-Plugin muss installiert sein (`docker compose version` funktioniert).

```sh
mkdir -p /root/docker/wichteljagd && cd /root/docker/wichteljagd
curl -fsSL -o docker-compose.yml https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/docker-compose.yml
curl -fsSLO https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/update.sh && chmod +x update.sh
docker compose up -d
```

Prüfen:

```sh
docker ps --filter name=wichteljagd       # wichteljagd sollte "healthy" sein
curl -s http://192.168.0.13:8090/healthz  # ok
```

Der Server braucht dafür die feste Adresse 192.168.0.13 – sonst startet der Container nicht
(dann `APP_BIND=0.0.0.0` in eine `.env` schreiben: lauscht auf allen Adressen des Servers).

### 4. nginx einrichten
Auf dem Rechner mit dem nginx eine Seite anlegen, z. B. `/etc/nginx/sites-available/wichteljagd.karl-warnecke.de`:

```nginx
server {
    listen 80;
    listen [::]:80;
    server_name wichteljagd.karl-warnecke.de;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl;
    listen [::]:443 ssl;
    http2 on;   # nginx älter als 1.25: stattdessen "listen 443 ssl http2;" und diese Zeile weglassen
    server_name wichteljagd.karl-warnecke.de;

    ssl_certificate     /etc/letsencrypt/live/wichteljagd.karl-warnecke.de/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/wichteljagd.karl-warnecke.de/privkey.pem;

    location / {
        proxy_pass http://192.168.0.13:8090;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

Aktivieren, Zertifikat holen und neu laden (bei Certbot):

```sh
ln -s /etc/nginx/sites-available/wichteljagd.karl-warnecke.de /etc/nginx/sites-enabled/
certbot certonly --nginx -d wichteljagd.karl-warnecke.de
nginx -t && systemctl reload nginx
```

Ist noch kein Zertifikat vorhanden, schlägt `nginx -t` mit dem 443er-Block fehl. Dann zuerst nur den
Port-80-Block aktivieren, `certbot` ausführen und danach den 443er-Block ergänzen.
Wird der nginx über eine Oberfläche verwaltet (z. B. Nginx Proxy Manager auf einem anderen Rechner): Domain
`wichteljagd.karl-warnecke.de`, Scheme `http`, Ziel `192.168.0.13`, Port `8090`, SSL-Zertifikat anfordern.

HTTPS ist Pflicht – ohne HTTPS lässt sich die App nicht installieren und der Offline-Modus funktioniert nicht.

### Andere Varianten

- **Caddy statt nginx direkt auf dem Docker-Server:** zusätzlich die `Caddyfile` holen und
  `docker compose --profile https up -d`. Caddy belegt Port 80/443 und nutzt `wichteljagd.karl-warnecke.de`.
  Ggf. `APP_BIND=127.0.0.1` in die `.env` setzen.
- **Nginx Proxy Manager in Docker auf demselben Server:** `docker-compose.npm.yml` als `docker-compose.yml`
  verwenden, `PROXY_NETWORK=<Netzwerk von NPM>` in die `.env`, in NPM als Ziel `wichteljagd` Port `8088`.

## Updates

Nichts zu tun: Sobald eine Änderung auf `main` landet, baut GitHub Actions das Image
(ca. 2–3 Minuten), Watchtower holt es innerhalb von 5 Minuten und startet die App neu.

**Sofort aktualisieren** – oder wenn sich die Compose-Datei im Repository geändert hat
(die aktualisiert Watchtower nicht): `update.sh` holt die aktuelle Compose-Datei (die `.env` bleibt),
lädt die neuesten Images, startet neu und prüft, ob die App antwortet.

```sh
cd /root/docker/wichteljagd
curl -fsSLO https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/update.sh && chmod +x update.sh
./update.sh
```

Bei der Nginx-Proxy-Manager-Variante zusätzlich in die `.env`:
`COMPOSE_URL=https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/docker-compose.npm.yml`

Bestimmte Version festhalten: In `docker-compose.yml` statt `:latest` den Tag `:sha-<commit>`
eintragen (Tags stehen unter *Packages* im GitHub-Repository). `update.sh` dann nicht verwenden –
es ersetzt die Compose-Datei durch die aktuelle Version aus dem Repository.

## Auf Handy und PC installieren

- **Android (Chrome):** Adresse öffnen, ⋮ → **App installieren**.
- **iPhone/iPad (Safari):** Teilen-Symbol → **Zum Home-Bildschirm**.
- **PC (Chrome, Edge):** Installations-Symbol rechts in der Adresszeile oder im Spiel unter
  Hauptmenü → **Als App installieren**.

Danach aktualisiert sich die App bei jedem Start mit Internet von selbst und läuft auch offline.
Bestenliste, Erfolge und Missionen liegen im Browser und gehören zur jeweiligen Webadresse; umziehen lassen sie
sich unter ⚙️ Einstellungen → Spielstand → **Herunterladen** bzw. **Importieren**.
