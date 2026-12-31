---
id: improve-grafana-security
title: Improve Grafana Security
sidebar_label: Improve Grafana Security
description: Secure Grafana access with an SSH tunnel, Nginx reverse proxy, and optional Google OAuth.
---

By default Grafana listens on port 3000 with HTTP and local password auth. This guide covers two ways to secure access to Grafana and shows how to add Google OAuth as an optional sign-in method.

Before setting up either the SSH tunnel or the Nginx reverse proxy, set `http_addr = 127.0.0.1` under `[server]` in `/etc/grafana/grafana.ini` and restart Grafana. Change the default admin password before making Grafana publicly accessible.

## Option 1 — SSH tunnel (simplest, no public exposure)

If only you and your team need Grafana access, the easiest hardening is to **not expose port 3000 at all** and reach it through an SSH tunnel. Use an account that allows local port forwarding. The [server hardening example](./hardening-server.md) disables TCP forwarding. If you moved SSH to port `2222`, add `-p 2222` to the command.

```bash
# On your local machine — forward localhost:3000 to the monitoring server
# Replace monitor.example.com with the monitoring server
ssh -N -L 127.0.0.1:3000:127.0.0.1:3000 cardano-op@monitor.example.com
```

Then open `http://localhost:3000` in your browser. No certificate, no domain name, no public port required. This is the recommended approach for most operators.

## Option 2 — Nginx reverse proxy with TLS

If you need Grafana accessible from multiple machines or want a proper HTTPS endpoint, use Nginx as a reverse proxy with a Let’s Encrypt certificate.

## Prerequisites

NGINX Reverse Proxy :
- You must have a proper domain name; and FQDN set to your grafana’s public IP address
- You can buy a domain name basically on any hosting site like namecheap.

Google OAuth (optional) :
- The example below restricts Google sign-in to accounts in your Google Workspace domain.

## Nginx Reverse Proxy

Nginx runs on the monitoring server and forwards requests to Grafana on `127.0.0.1:3000`. Keep port 3000 closed to external traffic.

### Nginx installation

**Install nginx**
```shell
sudo apt install nginx
```

**Check nginx status**
```shell
sudo systemctl status nginx
```

**Create Firewall Rules on your server**

Ports 80 and 443 need to be opened on your Grafana server — 80 for Certbot’s HTTP-01 renewal challenge, 443 for HTTPS. Add them to your nftables ruleset alongside your existing SSH and Cardano ports:

```bash
# Add to the input chain in /etc/nftables.conf
tcp dport { 80, 443 } accept
```

Then reload:

```bash
sudo nft --check --file /etc/nftables.conf && sudo nft -f /etc/nftables.conf
```

Now you should be able to visit your server's public IP address : `http://your-ip-address` which should lead to the default Nginx page.

**Create and edit an nginx config file for your Grafana server**

(replace `grafana.example.com` with your actual FQDN)
```shell
cd /etc/nginx/sites-enabled
sudo nano grafana.example.com.conf
```
Add this block
```shell
server { 
listen 80;
server_name grafana.example.com;

location / {
proxy_set_header Host $http_host;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_pass http://127.0.0.1:3000/;
} 
}
```

**Save your file and restart Nginx**
```shell
sudo nginx -t && sudo systemctl restart nginx
```

Verify the login page loads, but wait until HTTPS is configured before signing in.

**Nginx cleanup : remove the default enabled site**
```shell
sudo unlink /etc/nginx/sites-enabled/default  # only if this is the unused default site
```

### SSL certificate installation

Now that we have a working Reverse Proxy on our monitoring server, we are going to add SSL layer to encrypt properly access to your Cardano Stakepool Grafana dashboard. To do this, we are going to use a free SSL certificate provider, Let’s Encrypt, with Certbot.

**Use snap to install certbot**
```shell
sudo snap install core; sudo snap refresh core
sudo snap install --classic certbot
```

**Make a sym link so you can use certbot command anywhere**
```shell
sudo ln -s /snap/bin/certbot /usr/bin/certbot
```

**Start the installation and follow the instructions**
```shell
sudo certbot --nginx
```
Respond to prompts to configure your HTTPS settings (FQDN,email..).
At the end of installation, you should be able to access your Grafana Server with HTTPS :

`https://your-FQDN`

### Post install nginx hardening

**Configure WebSocket connections**

Edit `/etc/nginx/sites-enabled/grafana.example.com.conf`, replacing `grafana.example.com` with the hostname you used earlier. Add this block inside the HTTPS `server` block:
```shell
# Proxy Grafana Live WebSocket connections.
  location /api/live/ {
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $http_host;
    proxy_pass http://127.0.0.1:3000;
  }
```
Save and close.

**Nginx configuration file hardening**
```shell
sudo nano /etc/nginx/nginx.conf
```
Remove old cipher suites TLSv1.0 and TLSv1.1 : the SSL Settings should look like this :
```shell
##
# SSL Settings
##

ssl_protocols TLSv1.2 TLSv1.3; # Dropping SSLv3, ref: POODLE
ssl_prefer_server_ciphers on;
```

Optional connection and size limits for the `http` block. These apply to all sites unless overridden. Test dashboard imports before enforcing a request size limit.
```shell
## Start: Size Limits & Buffer Overflows ##
 client_body_buffer_size  3K;
 client_header_buffer_size 3k;
 # Adjust client_max_body_size to accommodate your largest dashboard.
 large_client_header_buffers 2 10k;
 ## END: Size Limits & Buffer Overflows ##

### Directive describes the zone, in which the session states are stored i.e. store in slimits. ###
### 1m can handle 32000 sessions with 32 bytes/session, set to 5m x 32000 session ###
  limit_conn_zone $binary_remote_addr zone=addr:5m;

### Control maximum number of simultaneous connections for one session i.e. ###
### restricts the amount of connections from a single ip address ###
   limit_conn addr 10;
```
Save and close.

**Restart Nginx server**
```shell
sudo nginx -t && sudo systemctl restart nginx
```

## Google OAuth setup

Follow the [Grafana Google OAuth guide](https://grafana.com/docs/grafana/latest/setup-grafana/configure-access/configure-authentication/google/) to add Google sign-in. Enforce two-step verification separately in Google.

### Activate 2FA on your Google Account

Connect to the Google account you created with your own mail address, and activate 2FA Authentication :

1- In the navigation panel, select Security.

2- Under “Signing in to Google,” select 2-Step Verification. Get started.

3- Follow the on-screen steps.

### Create Google API credentials

1- Go to  https://console.developers.google.com/apis/credentials and log in with the Google account you created with your own mail address.

2- Choose **Create Credentials → OAuth client ID**. If prompted, configure the consent screen for your intended audience.

3- Enter these settings :

- Application Type: Web Application
- Name: Grafana
- Authorized JavaScript Origins: `https://your-FQDN-used-to-access-your-grafana-server`
- Authorized Redirect URLs: `https://your-FQDN-used-to-access-your-grafana-server/login/google`

4- Click on Create

5- You’ll get a Client ID and Client Secret. Copy them.

### Edit Grafana config file

**Open grafana.ini**
```shell
sudo nano /etc/grafana/grafana.ini
```

**In the Server section, find this setting and modify it**
```shell
root_url = https://your-FQDN-used-to-access-your-grafana-server/
```

**Next, go to the Google Auth section and modify these settings**
```shell
[auth.google]
enabled = true
client_id = <copy your Google API client id>
client_secret = <copy your Google API client secret>
scopes = openid email profile
auth_url = https://accounts.google.com/o/oauth2/v2/auth
token_url = https://oauth2.googleapis.com/token
allowed_domains = example.com
allow_sign_up = false
skip_org_role_sync = true
```

Replace `example.com` with your Google Workspace domain. With `allow_sign_up = false`, the Google identity must already be linked to a Grafana user. Enable sign-up only if every eligible account in the domain may create a Grafana account. Protect the file containing the client secret.

**Restart grafana server**
```shell
sudo systemctl restart grafana-server.service
```

Access to your Grafana FQDN : `https://your-FQDN-used-to-access-your-grafana-server`

Test Google sign-in in a separate browser session while keeping your administrator session open.

### Optional: Admin configuration

**Give the Google account the administrator role only if required**

1- Access your Grafana UI with your local Admin account

2- In **Users**, assign the Google user the **Admin** role for the organization. The `skip_org_role_sync` setting above preserves manually assigned roles at sign-in.

3- Verify the permissions in the Google session. Retain a tested local administrator recovery path.

**Optional: hide the login form**

This hides the form but does not disable password authentication. Check your recovery procedure first.

```shell
sudo nano /etc/grafana/grafana.ini
```
In the [auth] section  :
```shell
disable_login_form = true
```
Save and close the file
