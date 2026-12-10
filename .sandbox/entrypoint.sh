#!/bin/sh
set -e
sudo /usr/local/bin/init-firewall.sh   # always runs, whatever the command
exec "$@"                              # then become the requested process
