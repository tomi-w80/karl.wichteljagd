# Wichteljagd – statische PWA, ausgeliefert von nginx (läuft ohne Root-Rechte auf Port 8088)
FROM nginxinc/nginx-unprivileged:1-alpine

COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY dist/ /usr/share/nginx/html/

EXPOSE 8088
HEALTHCHECK --interval=30s --timeout=3s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8088/healthz || exit 1
