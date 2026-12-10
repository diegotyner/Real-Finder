# Sandbox

Container for running Claude Code (and the dev server) isolated from the host.
Based on Anthropic's reference devcontainer, run with plain Docker Compose.

- `Dockerfile`: image (Node 24, Claude Code, firewall tools), runs as non-root `node`
- `init-firewall.sh`: outbound allowlist (GitHub, npm, Anthropic API); everything else blocked
- `entrypoint.sh`: runs the firewall on every container start, then the command
- `compose.yaml`: capabilities, port (localhost only), repo mount, volumes

All commands run from the repo root, in WSL. Git stays outside the container.

## Start / stop

```bash
docker compose -f .sandbox/compose.yaml up -d --build   # build if needed + start
docker compose -f .sandbox/compose.yaml logs            # check firewall self-test passed
docker compose -f .sandbox/compose.yaml stop            # stop (state kept)
```

## Use

```bash
docker compose -f .sandbox/compose.yaml exec dev claude                       # Claude
docker compose -f .sandbox/compose.yaml exec dev zsh                          # shell
docker compose -f .sandbox/compose.yaml exec dev npm run dev -- --host        # dev server → localhost:5173
```

## Verify

```bash
docker compose -f .sandbox/compose.yaml exec dev whoami                       # node
docker compose -f .sandbox/compose.yaml exec dev curl -m 5 https://example.com  # must fail
```

## After changing Dockerfile / firewall / compose.yaml

```bash
docker compose -f .sandbox/compose.yaml up -d --build --force-recreate
```

## Notes

- Repo is mounted at `/workspace`: edits are live both ways. Commit before letting Claude run unattended.
- Claude login + shell history live in Docker volumes (`real-finder_claude-config`,
  `real-finder_bashhistory`) and survive rebuilds.
- If npm or the Anthropic API start failing after a long uptime, restart (IPs are resolved at start):
  `docker compose -f .sandbox/compose.yaml restart`
- Container exits immediately? The firewall failed. Check `logs`.
