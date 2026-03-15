# NGINX - Complete Knowledge Guide

> A comprehensive Nginx learning document covering theory, hands-on labs, and assignments — from beginner to advanced.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Installation](#2-installation)
3. [Nginx Architecture](#3-nginx-architecture)
4. [Config File Structure](#4-config-file-structure)
5. [Directives & Contexts](#5-directives--contexts)
6. [Serve Static Files](#6-serve-static-files)
7. [Virtual Hosts (Server Blocks)](#7-virtual-hosts-server-blocks)
8. [Reverse Proxy](#8-reverse-proxy)
9. [Load Balancing](#9-load-balancing)
10. [SSL/TLS & HTTPS](#10-ssltls--https)
11. [Gzip Compression](#11-gzip-compression)
12. [Caching](#12-caching)
13. [Rate Limiting](#13-rate-limiting)
14. [Security Hardening](#14-security-hardening)
15. [Logging & Monitoring](#15-logging--monitoring)
16. [Nginx with Docker](#16-nginx-with-docker)
17. [Labs](#17-labs)
18. [Assignments](#18-assignments)
19. [Cheat Sheet](#19-cheat-sheet)

---

## 1. Overview

### What is Nginx?

**Nginx** (pronounced "engine-x") is a high-performance open-source web server created by **Igor Sysoev** in 2004. It was originally designed to solve the **C10K problem** — handling 10,000 concurrent connections.

### What is Nginx used for?

| Role | Description |
|---|---|
| **Web Server** | Serve static files (HTML, CSS, JS, images) |
| **Reverse Proxy** | Forward requests to backend servers |
| **Load Balancer** | Distribute traffic across multiple servers |
| **HTTP Cache** | Cache responses from upstream servers |
| **SSL Terminator** | Handle SSL/TLS on behalf of the backend |
| **API Gateway** | Rate limiting, auth, routing |

### Nginx vs Apache

| Criteria | Nginx | Apache |
|---|---|---|
| Architecture | Event-driven, async | Thread/Process-based |
| Concurrent connections | Excellent (low RAM) | Higher RAM usage |
| Static files | Extremely fast | Slower |
| Dynamic content | Requires FastCGI/proxy | Built-in mod_php |
| Config style | Server blocks | Virtual hosts + .htaccess |
| Market share | ~34% | ~30% |

### How does Nginx work?

```
Client Request
      │
      ▼
  [Nginx Master Process]
      │
      ├── Worker Process 1 ──── handles many connections (event loop)
      ├── Worker Process 2 ──── handles many connections (event loop)
      └── Worker Process N ──── handles many connections (event loop)
```

- **Master process**: reads config, manages worker processes
- **Worker processes**: actually handle requests (count = CPU cores)
- Each worker uses **non-blocking I/O** + **epoll/kqueue** to handle thousands of concurrent connections

---

## 2. Installation

### Ubuntu/Debian

```bash
# Install from default repo
sudo apt update
sudo apt install nginx

# Install latest version from nginx.org
sudo apt install curl gnupg2 ca-certificates lsb-release ubuntu-keyring
curl https://nginx.org/keys/nginx_signing.key | gpg --dearmor \
    | sudo tee /usr/share/keyrings/nginx-archive-keyring.gpg >/dev/null

echo "deb [signed-by=/usr/share/keyrings/nginx-archive-keyring.gpg] \
http://nginx.org/packages/ubuntu $(lsb_release -cs) nginx" \
    | sudo tee /etc/apt/sources.list.d/nginx.list

sudo apt update && sudo apt install nginx
```

### CentOS/RHEL/Rocky Linux

```bash
sudo dnf install nginx
# or
sudo yum install nginx
```

### macOS

```bash
brew install nginx
```

### Post-install verification

```bash
nginx -v                    # check version
nginx -V                    # version + compile options
sudo systemctl status nginx # check status
sudo systemctl start nginx  # start
sudo systemctl enable nginx # enable on boot
curl http://localhost        # test
```

### Important paths (Ubuntu)

| Path | Description |
|---|---|
| `/etc/nginx/nginx.conf` | Main config file |
| `/etc/nginx/conf.d/` | Additional config directory |
| `/etc/nginx/sites-available/` | Available virtual hosts (Ubuntu) |
| `/etc/nginx/sites-enabled/` | Active virtual hosts (symlinks) |
| `/var/www/html/` | Default web root |
| `/var/log/nginx/access.log` | Access log |
| `/var/log/nginx/error.log` | Error log |
| `/etc/nginx/snippets/` | Reusable config snippets |

---

## 3. Nginx Architecture

### Event-Driven Model

```
Traditional (Apache):           Nginx:

Request 1 → Thread 1            Request 1 ─┐
Request 2 → Thread 2            Request 2 ─┤─→ Worker (event loop)
Request 3 → Thread 3            Request 3 ─┘
...
(RAM grows linearly)            (RAM stays stable under heavy load)
```

### Connection Lifecycle

```
1. accept()     - Accept TCP connection
2. read()       - Read HTTP request
3. process()    - Parse headers, match location
4. upstream()   - Proxy to backend (if needed)
5. write()      - Send response to client
6. close/keep   - Close or keep connection (keep-alive)
```

### Request Processing Phases

Nginx processes each request through ordered phases:

1. `post-read` — request fully read
2. `server-rewrite` — rewrite at server level
3. `find-config` — find matching location block
4. `rewrite` — rewrite at location level
5. `post-rewrite`
6. `preaccess` — rate limiting, limit_conn
7. `access` — access control checks
8. `post-access`
9. `try-files` — process try_files directive
10. `content` — generate response (proxy_pass, return, etc.)
11. `log` — write to log

---

## 4. Config File Structure

### Basic nginx.conf

```nginx
# /etc/nginx/nginx.conf

user www-data;                      # user running worker processes
worker_processes auto;              # number of workers = CPU cores
pid /run/nginx.pid;                 # store master process PID

# Events configuration
events {
    worker_connections 1024;        # max connections per worker
    use epoll;                      # I/O multiplexing method (Linux)
    multi_accept on;                # accept multiple connections at once
}

# HTTP configuration
http {
    # MIME types
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    # Logging format
    log_format main '$remote_addr - $remote_user [$time_local] '
                    '"$request" $status $body_bytes_sent '
                    '"$http_referer" "$http_user_agent"';

    access_log /var/log/nginx/access.log main;
    error_log  /var/log/nginx/error.log warn;

    # Performance
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;

    # Include additional configs
    include /etc/nginx/conf.d/*.conf;
    include /etc/nginx/sites-enabled/*;
}
```

### Context hierarchy

```
main context (global)
│
├── events { }
│
└── http { }
    │
    ├── upstream { }        ← load balancing
    │
    └── server { }          ← virtual host
        │
        └── location { }    ← URL routing
            │
            └── location { } ← nested location
```

---

## 5. Directives & Contexts

### Key directives in the `server` block

```nginx
server {
    listen 80;                          # listening port
    listen [::]:80;                     # IPv6
    server_name example.com www.example.com;  # domain names

    root /var/www/html;                 # document root
    index index.html index.htm;         # default index files

    charset utf-8;                      # character encoding

    error_page 404 /404.html;           # custom error pages
    error_page 500 502 503 504 /50x.html;
}
```

### Location Block — The Most Important Directive

```nginx
# Syntax: location [modifier] uri { }

# 1. Exact match (=) — highest priority
location = /favicon.ico {
    log_not_found off;
    access_log off;
}

# 2. Preferential prefix (^~) — prefix match, skip regex check
location ^~ /images/ {
    root /data;
}

# 3. Case-sensitive regex (~)
location ~ \.php$ {
    fastcgi_pass unix:/run/php/php8.1-fpm.sock;
}

# 4. Case-insensitive regex (~*)
location ~* \.(jpg|jpeg|png|gif|ico|css|js)$ {
    expires 30d;
    add_header Cache-Control "public, no-transform";
}

# 5. Prefix match (no modifier) — lowest priority
location /api/ {
    proxy_pass http://backend;
}
```

### Location matching priority order

```
1. =     (exact match)            ← highest priority
2. ^~    (prefix, skip regex)
3. ~     (regex, case-sensitive)  ← evaluated in file order
   ~*    (regex, case-insensitive)
4. /prefix  (longest prefix wins) ← lowest priority
```

### Commonly used variables

```nginx
$host           # hostname from request (Host header)
$server_name    # server_name in config
$uri            # normalized request URI (no query string)
$request_uri    # full request URI (with query string)
$args           # query string
$request_method # GET, POST, PUT, ...
$remote_addr    # client IP address
$server_port    # server listening port
$scheme         # http or https
$http_NAME      # any request header (e.g. $http_user_agent)
$sent_http_NAME # sent response header
$status         # HTTP status code
$body_bytes_sent # bytes sent (excluding headers)
$request_time   # request processing time (seconds)
$upstream_addr  # upstream server address
$upstream_response_time # time for upstream to respond
```

---

## 6. Serve Static Files

### Basic configuration

```nginx
server {
    listen 80;
    server_name static.example.com;
    root /var/www/static;

    location / {
        try_files $uri $uri/ =404;
        # Try: file exists → directory exists → return 404
    }

    # Long-term cache for assets
    location ~* \.(css|js|jpg|jpeg|png|gif|ico|woff|woff2|ttf|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        access_log off;
    }

    # Do not cache HTML
    location ~* \.html$ {
        expires -1;
        add_header Cache-Control "no-store, no-cache, must-revalidate";
    }
}
```

### `try_files` — important directive

```nginx
# try_files file1 file2 ... fallback;

# Serve file, fallback to index.php if not found
try_files $uri $uri/ /index.php?$args;

# SPA routing — fallback to index.html
try_files $uri $uri/ /index.html;

# Return 404 if not found
try_files $uri $uri/ =404;

# Check file from multiple roots
try_files /cache$uri $uri @backend;
```

### Autoindex (directory listing)

```nginx
location /files/ {
    autoindex on;
    autoindex_exact_size off;  # show KB/MB instead of bytes
    autoindex_localtime on;    # use local time
}
```

---

## 7. Virtual Hosts (Server Blocks)

### Multiple domains on one server

```nginx
# /etc/nginx/sites-available/site1.conf
server {
    listen 80;
    server_name site1.com www.site1.com;
    root /var/www/site1;
    index index.html;
}

# /etc/nginx/sites-available/site2.conf
server {
    listen 80;
    server_name site2.com www.site2.com;
    root /var/www/site2;
    index index.html;
}
```

```bash
# Enable sites
sudo ln -s /etc/nginx/sites-available/site1.conf /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/site2.conf /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

### Default server

```nginx
# Default server when no domain matches
server {
    listen 80 default_server;
    server_name _;           # _ is a placeholder, matches nothing
    return 444;              # Close connection without sending a response
}
```

### Redirect www → non-www

```nginx
server {
    listen 80;
    server_name www.example.com;
    return 301 https://example.com$request_uri;
}

server {
    listen 80;
    server_name example.com;
    # main config here
}
```

---

## 8. Reverse Proxy

### Basic

```nginx
server {
    listen 80;
    server_name api.example.com;

    location / {
        proxy_pass http://localhost:3000;   # backend address

        # Important headers
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### Proxy with path rewriting

```nginx
location /api/ {
    # Trailing slash matters!
    # /api/users → http://backend/users  (strips /api prefix)
    proxy_pass http://localhost:3000/;
}

location /api/ {
    # No trailing slash after address
    # /api/users → http://backend/api/users  (preserves path)
    proxy_pass http://localhost:3000;
}
```

### Proxy Timeouts & Buffers

```nginx
location / {
    proxy_pass http://backend;

    # Timeouts
    proxy_connect_timeout   10s;   # timeout connecting to upstream
    proxy_send_timeout      30s;   # timeout sending request to upstream
    proxy_read_timeout      30s;   # timeout waiting for upstream response

    # Buffers (reduces load on upstream)
    proxy_buffering         on;
    proxy_buffer_size       4k;
    proxy_buffers           8 16k;
    proxy_busy_buffers_size 32k;

    # Retry on upstream failure
    proxy_next_upstream error timeout http_502 http_503;
}
```

### WebSocket Proxy

```nginx
location /ws/ {
    proxy_pass http://websocket_backend;

    # Required for WebSocket
    proxy_http_version 1.1;
    proxy_set_header Upgrade    $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host       $host;

    proxy_read_timeout 3600s;  # Keep long-lived connections open
}
```

---

## 9. Load Balancing

### Round Robin (default)

```nginx
upstream backend_pool {
    server 192.168.1.10:3000;
    server 192.168.1.11:3000;
    server 192.168.1.12:3000;
}

server {
    location / {
        proxy_pass http://backend_pool;
    }
}
```

### Weighted Round Robin

```nginx
upstream backend_pool {
    server 192.168.1.10:3000 weight=3;  # receives 3/5 requests
    server 192.168.1.11:3000 weight=1;  # receives 1/5 requests
    server 192.168.1.12:3000 weight=1;  # receives 1/5 requests
}
```

### Least Connections

```nginx
upstream backend_pool {
    least_conn;
    server 192.168.1.10:3000;
    server 192.168.1.11:3000;
}
```

### IP Hash (Session Persistence)

```nginx
upstream backend_pool {
    ip_hash;                          # same IP → same server
    server 192.168.1.10:3000;
    server 192.168.1.11:3000;
}
```

### Server Parameters

```nginx
upstream backend_pool {
    server 192.168.1.10:3000;
    server 192.168.1.11:3000 backup;          # only used when others are down
    server 192.168.1.12:3000 down;            # marked temporarily offline

    # Passive health check
    server 192.168.1.13:3000 max_fails=3      # mark down after 3 failures
                              fail_timeout=30s; # retry after 30s
}
```

### Consistent Hashing

```nginx
upstream backend_pool {
    hash $request_uri consistent;  # same URI → same server
    server 192.168.1.10:3000;
    server 192.168.1.11:3000;
}
```

---

## 10. SSL/TLS & HTTPS

### Install Let's Encrypt with Certbot

```bash
# Ubuntu
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d www.example.com

# Test auto-renewal
sudo certbot renew --dry-run
```

### Manual SSL configuration

```nginx
server {
    listen 443 ssl http2;
    server_name example.com;

    # Certificates
    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;

    # Protocols & Ciphers (Mozilla Modern config)
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384:ECDHE-ECDSA-CHACHA20-POLY1305:ECDHE-RSA-CHACHA20-POLY1305:DHE-RSA-AES128-GCM-SHA256:DHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;

    # Session
    ssl_session_cache   shared:SSL:10m;
    ssl_session_timeout 1d;
    ssl_session_tickets off;

    # OCSP Stapling
    ssl_stapling        on;
    ssl_stapling_verify on;
    ssl_trusted_certificate /etc/letsencrypt/live/example.com/chain.pem;
    resolver 8.8.8.8 1.1.1.1 valid=300s;

    # HSTS
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
}

# Redirect HTTP → HTTPS
server {
    listen 80;
    server_name example.com www.example.com;
    return 301 https://$host$request_uri;
}
```

### Security Headers

```nginx
# Add to server block
add_header X-Frame-Options           "SAMEORIGIN"  always;
add_header X-XSS-Protection          "1; mode=block" always;
add_header X-Content-Type-Options    "nosniff"     always;
add_header Referrer-Policy           "no-referrer-when-downgrade" always;
add_header Content-Security-Policy   "default-src 'self' http: https: data: blob: 'unsafe-inline'" always;
add_header Permissions-Policy        "camera=(), microphone=(), geolocation=()" always;
```

---

## 11. Gzip Compression

```nginx
http {
    gzip on;
    gzip_vary on;           # add Vary: Accept-Encoding header
    gzip_proxied any;       # compress proxied responses too
    gzip_comp_level 6;      # compression level 1-9 (6 is a good balance)
    gzip_min_length 256;    # don't compress files smaller than 256 bytes
    gzip_buffers 16 8k;

    gzip_types
        text/plain
        text/css
        text/javascript
        text/xml
        text/x-component
        application/json
        application/javascript
        application/x-javascript
        application/xml
        application/xhtml+xml
        application/rss+xml
        application/atom+xml
        application/vnd.ms-fontobject
        image/svg+xml
        font/truetype
        font/opentype;
}
```

---

## 12. Caching

### Browser Caching (Cache-Control headers)

```nginx
# Cache static assets
location ~* \.(css|js|png|jpg|jpeg|gif|ico|svg|woff|woff2)$ {
    expires 30d;
    add_header Cache-Control "public, max-age=2592000, immutable";
}

# Do not cache API responses
location /api/ {
    add_header Cache-Control "no-store, no-cache, must-revalidate, proxy-revalidate";
    add_header Pragma "no-cache";
    expires 0;
    proxy_pass http://backend;
}
```

### Proxy Cache (server-side)

```nginx
http {
    # Define cache zone
    proxy_cache_path /var/cache/nginx
        levels=1:2                    # directory structure
        keys_zone=my_cache:10m        # zone name, 10MB for metadata
        max_size=10g                  # max total disk usage
        inactive=60m                  # evict if unused for 60 minutes
        use_temp_path=off;

    server {
        location / {
            proxy_cache my_cache;
            proxy_cache_key "$scheme$request_method$host$request_uri";
            proxy_cache_valid 200 302 10m;   # cache 200/302 for 10 minutes
            proxy_cache_valid 404      1m;   # cache 404 for 1 minute
            proxy_cache_use_stale error timeout updating;  # serve stale on error

            add_header X-Cache-Status $upstream_cache_status;  # debug header

            proxy_pass http://backend;
        }
    }
}
```

### `$upstream_cache_status` values

| Value | Meaning |
|---|---|
| `HIT` | Served from cache |
| `MISS` | Not in cache, fetched from upstream |
| `EXPIRED` | Cache expired, re-fetched from upstream |
| `BYPASS` | Cache bypassed per config |
| `STALE` | Stale cache served (upstream error) |
| `UPDATING` | Cache is being updated |

---

## 13. Rate Limiting

### Limit Request Rate

```nginx
http {
    # Define zone: 1MB stores ~16000 IPs, max 10 req/s per IP
    limit_req_zone $binary_remote_addr zone=api_limit:10m rate=10r/s;
    limit_req_zone $binary_remote_addr zone=login_limit:10m rate=5r/m;

    server {
        location /api/ {
            limit_req zone=api_limit burst=20 nodelay;
            # burst=20: allow 20 extra burst requests
            # nodelay: process burst immediately, no queuing
            proxy_pass http://backend;
        }

        location /login {
            limit_req zone=login_limit burst=5;
            limit_req_status 429;   # return 429 when rate exceeded
        }
    }
}
```

### Limit Connections

```nginx
http {
    limit_conn_zone $binary_remote_addr zone=conn_limit:10m;

    server {
        location /download/ {
            limit_conn conn_limit 5;    # max 5 simultaneous connections per IP
            limit_rate 500k;            # limit bandwidth to 500KB/s per connection
        }
    }
}
```

---

## 14. Security Hardening

### Hide Nginx version

```nginx
http {
    server_tokens off;   # hide nginx version in headers and error pages

    # Remove Server header entirely (requires headers-more module)
    more_clear_headers Server;
}
```

### Restrict HTTP methods

```nginx
location / {
    limit_except GET HEAD POST {
        deny all;
    }
}
```

### Block by IP

```nginx
location /admin {
    allow 192.168.1.0/24;
    allow 10.0.0.1;
    deny all;
}
```

### Block bad User-Agents

```nginx
map $http_user_agent $blocked_agent {
    default         0;
    ~*malicious     1;
    ~*scanner       1;
    ~*harvester     1;
    ""              1;   # block empty user-agent
}

server {
    if ($blocked_agent) {
        return 403;
    }
}
```

### Prevent hotlinking

```nginx
location ~* \.(gif|jpg|jpeg|png)$ {
    valid_referers none blocked example.com *.example.com;
    if ($invalid_referer) {
        return 403;
    }
}
```

### Limit request size

```nginx
http {
    client_max_body_size  10m;   # max request body size
    client_body_timeout   12s;   # timeout reading body
    client_header_timeout 12s;   # timeout reading headers
    send_timeout          10s;   # timeout sending response
}
```

---

## 15. Logging & Monitoring

### Custom Log Format

```nginx
http {
    log_format main '$remote_addr - $remote_user [$time_local] '
                    '"$request" $status $body_bytes_sent '
                    '"$http_referer" "$http_user_agent"';

    # JSON format (easy to parse with ELK, Loki, etc.)
    log_format json_combined escape=json
        '{'
            '"time_local":"$time_local",'
            '"remote_addr":"$remote_addr",'
            '"request":"$request",'
            '"status":$status,'
            '"body_bytes_sent":$body_bytes_sent,'
            '"request_time":$request_time,'
            '"http_referer":"$http_referer",'
            '"http_user_agent":"$http_user_agent",'
            '"upstream_addr":"$upstream_addr",'
            '"upstream_response_time":"$upstream_response_time"'
        '}';

    access_log /var/log/nginx/access.log json_combined;
}
```

### Conditional Logging

```nginx
# Skip logging health checks and static assets
map $uri $loggable {
    ~^/health                  0;
    ~*\.(css|js|jpg|png|ico)$  0;
    default                    1;
}

access_log /var/log/nginx/access.log main if=$loggable;
```

### Log Rotation

```bash
# /etc/logrotate.d/nginx
/var/log/nginx/*.log {
    daily
    missingok
    rotate 52
    compress
    delaycompress
    notifempty
    create 0640 www-data adm
    sharedscripts
    postrotate
        nginx -s reopen   # send USR1 signal to open new log files
    endscript
}
```

### Stub Status (basic metrics)

```nginx
server {
    listen 127.0.0.1:80;
    location /nginx_status {
        stub_status;
        allow 127.0.0.1;
        deny all;
    }
}
```

```bash
curl http://127.0.0.1/nginx_status
# Active connections: 43
# server accepts handled requests
#  7368 7368 10993
# Reading: 0 Writing: 5 Waiting: 38
```

---

## 16. Nginx with Docker

### Basic Dockerfile

```dockerfile
FROM nginx:alpine

# Copy custom config
COPY nginx.conf /etc/nginx/nginx.conf

# Copy static files
COPY dist/ /usr/share/nginx/html/

EXPOSE 80
```

### docker-compose.yml for a fullstack app

```yaml
version: '3.8'

services:
  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./certbot/www:/var/www/certbot:ro
      - ./certbot/conf:/etc/letsencrypt:ro
    depends_on:
      - app
    restart: unless-stopped

  app:
    build: ./backend
    expose:
      - "3000"
    environment:
      - NODE_ENV=production
    restart: unless-stopped

  frontend:
    build: ./frontend
    expose:
      - "5000"
    restart: unless-stopped
```

### Nginx config for containerized app

```nginx
# /nginx/conf.d/app.conf
upstream backend {
    server app:3000;          # use Docker service name
}

upstream frontend {
    server frontend:5000;
}

server {
    listen 80;

    location /api/ {
        proxy_pass http://backend/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }

    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
    }
}
```

---

## 17. Labs

### Lab 1: Static File Server

**Goal**: Set up a web server serving static files with caching.

```bash
# Step 1: Create directory structure
sudo mkdir -p /var/www/lab1/{css,js,images}

# Step 2: Create test files
cat > /var/www/lab1/index.html << 'EOF'
<!DOCTYPE html>
<html>
<head>
    <title>Lab 1 - Static Server</title>
    <link rel="stylesheet" href="/css/style.css">
</head>
<body>
    <h1>Hello Nginx!</h1>
    <img src="/images/logo.png" alt="logo">
    <script src="/js/app.js"></script>
</body>
</html>
EOF

# Step 3: Create config
sudo nano /etc/nginx/sites-available/lab1
```

```nginx
server {
    listen 8001;
    server_name localhost;
    root /var/www/lab1;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    location ~* \.(css|js)$ {
        expires 7d;
        add_header Cache-Control "public";
        add_header X-Content-Type Cached;
    }

    location ~* \.(jpg|jpeg|png|gif|ico)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
    }
}
```

```bash
# Step 4: Enable and test
sudo ln -s /etc/nginx/sites-available/lab1 /etc/nginx/sites-enabled/
sudo nginx -t && sudo nginx -s reload
curl -I http://localhost:8001/css/style.css
# Verify: Cache-Control, Expires headers are present
```

---

### Lab 2: Reverse Proxy + Node.js Backend

**Goal**: Use Nginx as a reverse proxy for a Node.js app.

```bash
# Step 1: Create a simple Node.js server
mkdir ~/lab2-backend && cd ~/lab2-backend
cat > server.js << 'EOF'
const http = require('http');
const server = http.createServer((req, res) => {
    res.writeHead(200, {'Content-Type': 'application/json'});
    res.end(JSON.stringify({
        message: 'Hello from Node.js!',
        path: req.url,
        headers: req.headers
    }));
});
server.listen(3000, () => console.log('Backend running on :3000'));
EOF

node server.js &
```

```nginx
# /etc/nginx/sites-available/lab2
server {
    listen 8002;
    server_name localhost;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        add_header X-Upstream-Addr $upstream_addr always;
    }
}
```

```bash
# Test
curl http://localhost:8002/api/test
# Verify: X-Real-IP, X-Forwarded-For appear in response headers
```

---

### Lab 3: Load Balancing

**Goal**: Load balance across 3 backend instances.

```bash
# Start 3 backends on different ports
for port in 3001 3002 3003; do
  cat > /tmp/server_$port.js << EOF
const http = require('http');
http.createServer((req, res) => {
    res.end(JSON.stringify({server: 'backend-$port', pid: process.pid}));
}).listen($port);
console.log('Server $port running');
EOF
  node /tmp/server_$port.js &
done
```

```nginx
# /etc/nginx/sites-available/lab3
upstream app_cluster {
    server 127.0.0.1:3001 weight=1;
    server 127.0.0.1:3002 weight=2;
    server 127.0.0.1:3003 weight=1;

    keepalive 32;  # maintain 32 idle connections
}

server {
    listen 8003;

    location / {
        proxy_pass http://app_cluster;
        proxy_http_version 1.1;
        proxy_set_header Connection "";
        add_header X-Served-By $upstream_addr always;
    }
}
```

```bash
# Test distribution
for i in $(seq 1 10); do
    curl -s http://localhost:8003 | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['server'])"
done
# Observe requests distributed according to weight
```

---

### Lab 4: SSL/TLS with Self-Signed Certificate

**Goal**: Configure HTTPS with a self-signed certificate.

```bash
# Generate self-signed certificate
sudo mkdir -p /etc/nginx/ssl
sudo openssl req -x509 -nodes -days 365 \
    -newkey rsa:2048 \
    -keyout /etc/nginx/ssl/nginx-selfsigned.key \
    -out /etc/nginx/ssl/nginx-selfsigned.crt \
    -subj "/C=US/ST=CA/L=SanFrancisco/O=Lab/CN=localhost"

sudo openssl dhparam -out /etc/nginx/ssl/dhparam.pem 2048
```

```nginx
# /etc/nginx/sites-available/lab4
server {
    listen 80;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name localhost;

    ssl_certificate     /etc/nginx/ssl/nginx-selfsigned.crt;
    ssl_certificate_key /etc/nginx/ssl/nginx-selfsigned.key;
    ssl_dhparam         /etc/nginx/ssl/dhparam.pem;

    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_prefer_server_ciphers on;
    ssl_session_cache shared:SSL:10m;

    add_header Strict-Transport-Security "max-age=31536000" always;
    add_header X-Frame-Options DENY always;

    root /var/www/html;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

```bash
curl -k https://localhost           # -k skips SSL verification
curl -k -I https://localhost        # inspect response headers
```

---

### Lab 5: Rate Limiting

**Goal**: Implement rate limiting to protect an API.

```nginx
# /etc/nginx/sites-available/lab5
# (define limit zones in http block)
# limit_req_zone $binary_remote_addr zone=api:10m rate=5r/s;
# limit_req_zone $binary_remote_addr zone=login:10m rate=3r/m;

server {
    listen 8005;

    location /api/ {
        limit_req zone=api burst=10 nodelay;
        limit_req_status 429;
        return 200 '{"status": "ok"}';
        add_header Content-Type application/json;
    }

    location /login {
        limit_req zone=login burst=3;
        limit_req_status 429;
        return 200 '{"status": "login ok"}';
        add_header Content-Type application/json;
    }
}
```

```bash
# Test rate limiting
for i in $(seq 1 20); do
    code=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:8005/api/test)
    echo "Request $i: HTTP $code"
done
```

---

### Lab 6: Nginx Caching

**Goal**: Set up proxy cache to improve performance.

```nginx
# /etc/nginx/nginx.conf (inside http block)
proxy_cache_path /tmp/nginx_cache
    levels=1:2
    keys_zone=demo_cache:5m
    max_size=100m
    inactive=10m;

server {
    listen 8006;

    location / {
        proxy_cache demo_cache;
        proxy_cache_valid 200 30s;
        proxy_cache_use_stale error timeout;

        add_header X-Cache-Status $upstream_cache_status always;

        proxy_pass http://127.0.0.1:3000;
    }

    # Cache purge endpoint
    location /purge/ {
        proxy_cache_purge demo_cache "$scheme$request_method$host$1";
    }
}
```

```bash
# First request: MISS (slow)
time curl -s -o /dev/null http://localhost:8006/data
curl -I http://localhost:8006/data | grep X-Cache

# Second request: HIT (fast)
time curl -s -o /dev/null http://localhost:8006/data
curl -I http://localhost:8006/data | grep X-Cache
```

---

## 18. Assignments

### Assignment 1: Personal Portfolio Server ⭐

**Requirements:**
- Serve a static website (HTML/CSS/JS) with Nginx
- Enable gzip compression
- Configure browser caching appropriately for each file type
- Hide the Nginx version
- Set up a custom 404 error page

**Checklist:**
- [ ] Website loads at `http://localhost`
- [ ] `curl -I` does not reveal the Nginx version
- [ ] Response headers include `Content-Encoding: gzip`
- [ ] CSS/JS files have a long `Cache-Control` `max-age`
- [ ] Accessing a non-existent URL shows the custom 404 page

---

### Assignment 2: Multi-Service Reverse Proxy ⭐⭐

**Requirements:**
- Build 2 backend services (Python Flask or Node.js)
  - Service A: `/api/users` returns a list of users (JSON)
  - Service B: `/api/products` returns a list of products (JSON)
- Nginx reverse proxy routes correctly to each service
- Configure CORS headers in Nginx
- Separate access logs for each service

**Checklist:**
- [ ] `GET /api/users` → Service A
- [ ] `GET /api/products` → Service B
- [ ] Response includes `Access-Control-Allow-Origin` header
- [ ] Each service has its own access log file
- [ ] `X-Real-IP` header is correctly forwarded

---

### Assignment 3: High Availability Load Balancer ⭐⭐⭐

**Requirements:**
- Run 3 instances of the same app (Docker or different ports)
- Nginx load balances using weighted round robin
- Configure passive health checks
- When 1 backend goes down, traffic automatically shifts to remaining backends
- Configure keepalive connections to upstream
- Expose metrics at `/nginx_status`

**Checklist:**
- [ ] Traffic distributed correctly according to weight
- [ ] Killing 1 backend → requests still succeed
- [ ] `max_fails` and `fail_timeout` work correctly
- [ ] `/nginx_status` is accessible
- [ ] `X-Served-By` response header shows which backend served the request

---

### Assignment 4: Secure HTTPS Server ⭐⭐⭐

**Requirements:**
- Configure HTTPS with Let's Encrypt (if you have a domain) or self-signed cert
- HTTP automatically redirects to HTTPS (301)
- Configure HSTS header
- Full security headers (X-Frame-Options, CSP, etc.)
- Disable TLS 1.0 and 1.1, use TLS 1.2+ only
- Test with SSL Labs or `testssl.sh`

**Checklist:**
- [ ] `curl http://...` returns 301 redirect to HTTPS
- [ ] Response includes `Strict-Transport-Security` header
- [ ] SSL test achieves at least grade B (A with a real domain)
- [ ] TLS 1.0/1.1 are disabled
- [ ] `X-Frame-Options`, `X-Content-Type-Options` headers are present

---

### Assignment 5: Full-Stack Application Deployment ⭐⭐⭐⭐

**Requirements:**
Build a complete system with Docker Compose:

```
                         ┌─────────────────┐
Internet ──→ Nginx ──────┤ Static Frontend  │ (React/Vue)
              │           └─────────────────┘
              │           ┌─────────────────┐
              └──── /api/ ┤   API Backend    │ (Node/Python)
                          └────────┬────────┘
                                   │
                          ┌────────▼────────┐
                          │    Database      │ (PostgreSQL)
                          └─────────────────┘
```

- Nginx serves React/Vue build files (SPA routing with `try_files`)
- `/api/*` proxied to backend container
- SSL with self-signed cert
- Rate limiting on `/api/` endpoints
- Gzip compression
- Proxy cache for GET requests

**Checklist:**
- [ ] `docker-compose up` starts the entire system
- [ ] Frontend SPA routing works (F5/refresh does not cause 404)
- [ ] API calls from frontend reach backend through Nginx
- [ ] Rate limiting can be verified with a test script
- [ ] HTTPS redirect works

---

### Assignment 6: Nginx as an API Gateway ⭐⭐⭐⭐⭐

**Advanced requirements:**
- Subdomain-based routing:
  - `api.local` → backend API
  - `static.local` → static file server
  - `admin.local` → admin panel (IP-restricted)
- JWT-based auth using the `auth_request` module
- Per-user rate limiting (from JWT claims)
- Request/Response transformation
- Circuit breaker pattern with `proxy_next_upstream`
- Structured JSON logging

---

## 19. Cheat Sheet

### Nginx Commands

```bash
nginx -t                    # test config syntax
nginx -T                    # test + dump full config
nginx -s reload             # graceful config reload
nginx -s reopen             # reopen log files
nginx -s stop               # fast shutdown
nginx -s quit               # graceful shutdown

sudo systemctl reload nginx # reload via systemd (preferred)

# View processes
ps aux | grep nginx

# Tail logs in real time
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### Debug Tips

```bash
# Test a specific config file
nginx -t -c /path/to/nginx.conf

# Dump running config (including all includes)
nginx -T 2>/dev/null | grep -A5 "server_name example.com"

# Check which ports Nginx is listening on
ss -tlnp | grep nginx

# Test responses
curl -v http://localhost                        # verbose, shows all headers
curl -I http://localhost                        # headers only
curl -k https://localhost                       # skip SSL verification
curl -H "Host: example.com" http://localhost    # test with custom Host header
```

### Location Modifier Quick Reference

```
=    exact match        (highest priority)
^~   prefix, no regex  (second priority)
~    regex sensitive    (third, first match wins)
~*   regex insensitive  (third, first match wins)
     no modifier        (lowest, longest prefix wins)
```

### Return vs Rewrite

```nginx
# return: simple, prefer this
return 301 https://$host$request_uri;
return 200 "OK";
return 404;

# rewrite: more powerful, use when you need capture groups
rewrite ^/old/(.*)$ /new/$1 permanent;   # 301
rewrite ^/old/(.*)$ /new/$1 redirect;    # 302
rewrite ^/old/(.*)$ /new/$1 last;        # find a new matching location
rewrite ^/old/(.*)$ /new/$1 break;       # stop rewrite processing
```

---

## References

- [Nginx Official Docs](https://nginx.org/en/docs/)
- [Nginx Wiki](https://www.nginx.com/resources/wiki/)
- [Mozilla SSL Config Generator](https://ssl-config.mozilla.org/)
- [SSL Labs Test](https://www.ssllabs.com/ssltest/)
- [Nginx Playground](https://nginx-playground.wizardzines.com/)

---

*Document created: 2026-03-15*
