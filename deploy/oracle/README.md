# Playground CRM on Oracle Cloud ARM64

One Linux Ampere A1 VM runs Nginx, the CRM API, the BullMQ worker, PostgreSQL with pgvector, Redis, and the Cloudflare Tunnel connector. The Compose project stores PostgreSQL, Redis AOF, and private uploads in separate persistent volumes. PostgreSQL and Redis join only an internal Docker network. The hosted configuration publishes no Docker ports.

## Verify Always Free before provisioning

1. Sign in to a **Free Tier tenancy** and select its **home region**. Check Compute and Block Volume usage across the tenancy, including stopped instances and unattached volumes. A Free Trial credit balance is separate from Always Free.
2. In **Compute → Instances → Create instance**, select an Oracle-provided Ubuntu 24.04 **ARM64/aarch64** platform image and **VM.Standard.A1.Flex**. Select **1 OCPU and 8 GB RAM**. Over a 31-day month that is 744 OCPU-hours and 5,952 GB-hours, within the currently documented 1,500 and 9,000 monthly allowances, before any other A1 usage. The Free Tier limit and tenancy console are the gates if other Oracle pages show different numbers.
3. Set a **75 GB** boot volume on the included performance tier and keep the combined boot and block volumes at or below the documented home-region allowance. Use the boot disk for the first deployment. Verify the image, boot volume, networking, and egress are within the tenancy's free allowances. Use an existing free-eligible VCN/subnet or the console's VCN option with an internet gateway. Use only a free-eligible public address if needed for SSH and Tunnel egress.
4. Review the configuration and estimate before clicking **Create**. Continue only if the tenancy shows the shape and storage covered by Always Free with zero incremental cost and without trial credits. Skip paid images, add-ons, load balancers, NAT services and higher disk performance. If capacity is unavailable, try another availability domain in the home region or retry later.
5. Use an SSH key and allow ingress on port 22 only from your admin IP. Allow outbound package and container downloads over HTTPS, DNS as needed, and Cloudflare Tunnel over TCP/UDP 7844. Leave ports 80, 443, 3000, 5432 and 6379 closed to inbound traffic. After creation, verify `uname -m` returns `aarch64` and confirm actual usage in OCI Cost Analysis. Oracle can reclaim idle free instances. The off-VM restore drill below covers that risk.

[OCI Always Free resources](https://docs.oracle.com/en-us/iaas/Content/FreeTier/freetier_topic-Always_Free_Resources.htm) · [Docker Engine for Ubuntu](https://docs.docker.com/engine/install/ubuntu/) · [Tunnel requirements](https://developers.cloudflare.com/tunnel/get-started/)

## Build and test with sample data

Install Docker Engine, Buildx and the Compose plugin from Docker's Ubuntu repository. Keep Docker control restricted to trusted administrators. Run commands from the repo root. Generate independent random values for a fresh environment file. Use hex for the PostgreSQL password because Compose interpolates it into a connection URL.

```bash
umask 077
(
  set -o noclobber
  {
    printf '%s\n' 'CRM_ORIGIN=http://127.0.0.1:5180'
    for key in POSTGRES_PASSWORD JWT_ACCESS_SECRET JWT_REFRESH_SECRET \
      CONNECTOR_OAUTH_STATE_SECRET CONNECTOR_CREDENTIAL_ENCRYPTION_KEY \
      CLIENT_SHARE_TOKEN_SECRET METRICS_TOKEN; do
      printf '%s=%s\n' "$key" "$(openssl rand -hex 32)"
    done
  } > .env.oracle-sample
)

sample() {
  docker compose -p playground-arm-sample --env-file .env.oracle-sample \
    -f deploy/oracle/compose.yaml -f deploy/oracle/compose.sample.yaml "$@"
}
sample config --quiet
sample build --pull
sample up -d
sample run --rm --no-deps sample
sample run --rm --no-deps sample node sample.mjs smoke
```

Use a unique name for each disposable sample or restore project. The sample overlay clears Groq and OpenAI credentials and publishes only loopback port 5180. Its demo password is intentionally public. From a different machine, forward port 5180 through SSH before opening the app. Run `sample down` to stop it and keep its volumes.

Check the actual architecture and native dependencies on the VM before enabling access:

```bash
sample exec -T api node -e '
  if (process.arch !== "arm64") process.exit(1);
  for (const name of ["@prisma/client", "@napi-rs/canvas"]) require(name);
  const msgpack = require("msgpackr");
  if (msgpack.unpack(msgpack.pack("sample")) !== "sample") process.exit(1);
  console.log(process.platform, process.arch);
'
sample exec -T postgres psql -U playground -d playground -c \
  "SELECT extname, extversion FROM pg_extension WHERE extname IN ('vector','pgcrypto','pg_trgm');"
sample exec -T redis redis-cli PING
sample ps
```

The pinned Docker Hub indexes contain ARM64 manifests for Node 22.23.5 Bookworm, Nginx 1.28 Alpine, pgvector 0.8.2 with PostgreSQL 17, Redis 7.4 Bookworm, and cloudflared 2026.12.0. Compose explicitly selects `linux/arm64`. npm installs target-platform dependencies in each image. The lockfiles include ARM64 esbuild, glibc Rollup and glibc canvas packages. The pinned optional msgpackr-extract package ships a musl ARM64 binary, so the Bookworm containers use msgpackr's built-in JavaScript path. Prisma 6.6.0 downloads its Linux ARM64 OpenSSL 3 engines during generation. PDF.js browser assets are JavaScript and WASM. PostgreSQL's image supplies pgvector and the prerequisite extension packages. Recheck manifests and rerun this smoke test when updating pinned image digests.

## AI and a future hosted launch

Create a separate `.env.oracle` with independent secrets as above and set `CRM_ORIGIN=https://<your-approved-crm-hostname>`. Use `-p playground-arm`, the base Compose file only, and `--env-file .env.oracle`. Keep production and sample volumes separate.

Use a Groq project on its **Free** plan. Add `GROQ_API_KEY` only to the server environment. Defaults are Groq's `openai/gpt-oss-20b` for generation and `whisper-large-v3-turbo` for transcription. A key is optional for launching the CRM. Under a provider error, chat is still stored, core CRUD and scheduled delivery remain available, and Memory can use lexical results. AI synthesis and transcription can report unavailable.

Leave `AI_PROVIDER=groq`, `OPENAI_EMBEDDINGS_ENABLED=false` and `OPENAI_API_KEY=` for the $0 configuration. An OpenAI key by itself enables nothing. OpenAI generation and transcription require `AI_PROVIDER=openai` and its key. OpenAI embeddings require their own flag and key. These opt-ins can incur charges. The prior automatic Groq-to-OpenAI fallback has been removed. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [Groq spend controls](https://console.groq.com/docs/spend-limits)

On a fresh hosted installation, create separate CRM logins for the three users. The existing founder seed script accepts a private version-1 seed file with their **password verifiers**. Keep it outside the repository and mount it only for the one-time seed. After `up -d --wait postgres redis` and `run --rm migrate`, run the following with the base profile and hosted environment:

```bash
docker compose -p playground-arm --env-file .env.oracle -f deploy/oracle/compose.yaml \
  run --rm --no-deps -v /secure/founder-seed.json:/run/founder-seed.json:ro \
  -e PLAYGROUND_FOUNDER_SEED_FILE=/run/founder-seed.json migrate \
  node --import tsx scripts/seed-founders.ts
```

Use fresh founder verifiers on an empty installation. Importing hosted records or files is a separate cutover and requires a verified source backup and explicit approval. Core browser alerts require no keys. Closed-tab browser push requires a locally generated VAPID key pair and HTTPS.

## Cloudflare Access setup for three people

An existing domain already on Cloudflare avoids buying a domain for this setup. Keep Cloudflare Zero Trust on Free. Prepare the Access application **before** publishing a hostname or starting the connector.

1. In **Zero Trust → Access controls → Applications**, create a **Self-hosted** web application covering the entire approved host, including `/v1`. Enable **One-time PIN** as the login method. Keep CRM sign-in enabled as the second layer.
2. Create one **Allow** policy with **Include → Emails** containing exactly the three approved addresses. Fill in `<founder-one-email>`, `<founder-two-email>` and `<founder-three-email>` at cutover. Leave default deny in place and omit Bypass and broad domain rules.
3. Prepare a named, remotely managed Cloudflare Tunnel. In its Published Application route, set the origin to `http://web:8080`. Enable **Protect with Access** in the origin settings using the Zero Trust team name and the Access application's audience tag. That makes the connector verify the application token as well as the edge policy. Store the connector token privately as `CLOUDFLARE_TUNNEL_TOKEN` in `.env.oracle`.
4. Wait for explicit DNS authorization before saving the published route if it will create a record. Later, start the base stack and connector with `--profile access up -d --build`. Confirm all three allowlisted accounts reach CRM sign-in, a fourth account is denied, and direct requests to the VM address cannot reach the web app, PostgreSQL or Redis. Keep webhook routes behind Access unless a separate authenticated integration is approved.

[Cloudflare Access Free](https://www.cloudflare.com/sase/products/access/) · [Private web app with email PIN](https://developers.cloudflare.com/cloudflare-one/setup/secure-private-apps/private-web-app/) · [Protect with Access](https://developers.cloudflare.com/tunnel/reference/origin-parameters/)

## Off-VM backup and restore

Store encrypted archives on a separate machine or disk you already own. This requires no paid storage account. Keep the age decryption key in a separate secure location and keep a separate encrypted copy of `.env.oracle` plus the deployed source revision. A VM snapshot alone is insufficient if the tenancy or VM is unavailable.

Run the following on the **backup machine** with `age` installed. Schedule it daily in a maintenance window. The script stops API and worker writers, dumps PostgreSQL, stops Redis cleanly, archives its AOF and the uploaded files, then starts the services again. Monitor backup failures and free disk space. The temporary working directory on the VM needs space for the dump plus the volume archive.

```bash
set -euo pipefail
umask 077
file="crm-$(date -u +%F-%H%M%S).tar.age"
ssh -T crm-arm 'cd /srv/playground && bash deploy/oracle/backup.sh -p playground-arm --env-file .env.oracle -f deploy/oracle/compose.yaml' \
  | age -r "$AGE_RECIPIENT" -o "$file.partial"
mv -- "$file.partial" "$file"
sha256sum -- "$file" > "$file.sha256"
```

Keep seven daily and four weekly copies as disk space allows. Copy a weekly archive to another existing disk if one is available. Test decryption and restore regularly. Daily backups can lose changes made since the last successful snapshot.

Restore to a **fresh Compose project** using the same source revision and database major version. For a drill, use synthetic data, the sample overlay, and a new project name. Keep the Tunnel off until the recovered service is verified. On the recovery host, verify the archive checksum and decrypt into a protected empty directory:

```bash
umask 077
sha256sum -c "$file.sha256"
restore_dir=$(mktemp -d)
age -d -i "$AGE_IDENTITY_FILE" "$file" | tar -xf - -C "$restore_dir" pg.dump volumes.tar

restore() {
  docker compose -p playground-arm-restore --env-file .env.oracle-restore \
    -f deploy/oracle/compose.yaml "$@"
}
restore up -d --wait postgres
restore exec -T postgres pg_restore --exit-on-error --single-transaction \
  --no-owner --no-privileges -U playground -d playground < "$restore_dir/pg.dump"
restore run --rm -T --no-deps volume-tools --numeric-owner -C /backup -xf - < "$restore_dir/volumes.tar"
restore up -d --build
```

Verify the expected uploads download byte-for-byte, a known message and account are present, and a queued test job delivers once. Use the sample overlay and loopback port for the restore smoke test, with the original sample stack stopped if it used the same port. For a real recovery, restore server secrets from their separate encrypted copy and verify privately before deciding whether to reconnect the approved hostname. Remove temporary plaintext backup files once the drill is complete. Never run two workers pointed at the same recovered database and queue during cutover.
