# Wichteljagd auf dem eigenen Server (Docker)

Ziel: Die App läuft unter einer eigenen Adresse mit HTTPS (im Folgenden `wichteljagd.example.de` –
durch die echte Domain ersetzen) und aktualisiert sich selbst.

```
Änderung auf main ──► GitHub Actions: Tests + Image bauen ──► ghcr.io/tomi-w80/karl.wichteljagd:latest
                                                                   │
Server: Watchtower prüft alle 5 Minuten ◄──────────────────────────┘
        └─► startet den Container mit dem neuen Image neu
Handy:  nächster Start der App mit Internet lädt die neue Version
```

Die Wichteljagd verwendet eigene Containernamen (`wichteljagd`, `wichteljagd-watchtower`) und standardmäßig
Port **8089**, damit sie neben dem Lebenssimulator (8088) auf demselben Server laufen kann.

## Einmalige Einrichtung

### 1. DNS
Beim Domain-Anbieter einen **A-Record** (und ggf. AAAA für IPv6) anlegen:
`wichteljagd.example.de` → IP-Adresse des Servers.

### 2. Docker
Docker Engine mit Compose-Plugin muss installiert sein (`docker compose version` funktioniert).

### 3. Dateien auf den Server
Das Image `ghcr.io/tomi-w80/karl.wichteljagd` ist nach dem ersten Bau zunächst privat. Entweder in GitHub unter
*Packages → karl.wichteljagd → Package settings* auf **Public** stellen, oder auf dem Server `docker login ghcr.io`
ausführen und in der Compose-Datei die Zeile mit `config.json` bei Watchtower einkommentieren.

```sh
mkdir -p /root/docker/wichteljagd && cd /root/docker/wichteljagd
# Variante A, C und D:
curl -fsSL -o docker-compose.yml https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/docker-compose.yml
curl -fsSLO https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/Caddyfile
# Variante B (Nginx Proxy Manager):
curl -fsSL -o docker-compose.yml https://raw.githubusercontent.com/tomi-w80/karl.wichteljagd/main/deploy/docker-compose.npm.yml
```

### 4. Starten

**Variante A – auf dem Server läuft noch nichts auf Port 80/443:**
Caddy übernimmt HTTPS inklusive Let's-Encrypt-Zertifikat automatisch.

```sh
cd /root/docker/wichteljagd
echo "DOMAIN=wichteljagd.example.de" > .env
docker compose --profile https up -d
```

**Variante B – Nginx Proxy Manager (läuft selbst in Docker):**

Nginx Proxy Manager erreicht `127.0.0.1` des Servers nicht – dort ist er selbst gemeint. Deshalb kommt die
Wichteljagd mit in das Docker-Netzwerk von Nginx Proxy Manager. Netzwerknamen herausfinden:

```sh
docker ps --format '{{.Names}}\t{{.Image}}\t{{.Networks}}' | grep -i proxy
```

Den Namen aus der letzten Spalte (z. B. `npm_default`) eintragen und starten:

```sh
cd /root/docker/wichteljagd
echo "PROXY_NETWORK=npm_default" > .env
docker compose up -d
```

In Nginx Proxy Manager unter *Hosts → Proxy Hosts → Add Proxy Host*:

- **Details:** Domain `wichteljagd.example.de`, Scheme `http`, Forward Hostname `wichteljagd`,
  Forward Port `8088` (im Docker-Netz gilt der interne Port), „Block Common Exploits“ an
- **SSL:** „Request a new SSL Certificate“, „Force SSL“ und „HTTP/2 Support“ an

**Variante C – Reverse-Proxy auf einem anderen Rechner im Netz (z. B. 192.168.0.1 → 192.168.0.13:8089):**

```sh
cd /root/docker/wichteljagd
echo "APP_BIND=192.168.0.13" > .env
docker compose up -d
```

Im Reverse-Proxy `wichteljagd.example.de` mit HTTPS auf `http://192.168.0.13:8089` weiterleiten.
Der Docker-Server sollte eine feste IP-Adresse haben (sonst `APP_BIND=0.0.0.0`).

**Variante D – anderer Reverse-Proxy direkt auf dem Docker-Server (nginx, Caddy, Traefik ohne Docker):**

```sh
cd /root/docker/wichteljagd
docker compose up -d
```

Im Proxy `wichteljagd.example.de` mit HTTPS auf `http://127.0.0.1:8089` weiterleiten.
(Anderer Port: z. B. `APP_PORT=8090` in eine `.env` neben der Compose-Datei.)

HTTPS ist Pflicht – ohne HTTPS lässt sich die App nicht installieren und der Offline-Modus funktioniert nicht.

### 5. Prüfen

```sh
docker ps --filter name=wichteljagd       # wichteljagd sollte "healthy" sein
curl -s http://127.0.0.1:8089/healthz     # ok
docker logs wichteljagd-watchtower
```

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
