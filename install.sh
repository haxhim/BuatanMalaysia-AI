#!/bin/sh
# BuatanMalaysia AI by Hex. Run from the source checkout or the extracted Studio ZIP.
set -eu

action=${1:-install}
case "$action" in -h|--help) action=help ;; off) action=stop ;; esac
if [ "$#" -gt 1 ]; then printf '%s\n' 'Usage: sh install.sh [install|start|stop|off|restart|status|logs|shortcut|launch|help]' >&2; exit 2; fi
accent= normal=
if [ -t 1 ] && [ -z "${NO_COLOR+x}" ] && [ "${TERM:-dumb}" != dumb ]; then
  accent=$(printf '\033[1;36m'); normal=$(printf '\033[0m')
fi
printf '\n%sBuatanMalaysia AI by Hex%s\n' "$accent" "$normal"
printf '%s\n' '----------------------------------------'

fail() { printf '\nError: %s\n' "$*" >&2; exit 1; }
say() { printf '  %s\n' "$*"; }
has() { command -v "$1" >/dev/null 2>&1; }
show_mascot() {
  mascot_png= mascot_text=
  for brand in "$root/studio/public/brand" "$root/local-dist/brand"; do
    if [ -z "$mascot_png" ] && [ -f "$brand/mascot-pixel.png" ] && [ -s "$brand/mascot-pixel.png" ]; then mascot_png=$brand/mascot-pixel.png; fi
    if [ -z "$mascot_text" ] && [ -f "$brand/mascot-cli.txt" ] && [ -r "$brand/mascot-cli.txt" ]; then mascot_text=$brand/mascot-cli.txt; fi
  done
  # Only known graphical terminals receive image data. Multiplexers and redirected
  # output use the same text artwork as plain terminals.
  terminal=
  if [ -n "$accent" ] && [ -n "$mascot_png" ] && [ -r "$mascot_png" ] && [ -z "${TMUX:-}${STY:-}${CI:-}" ]; then
    case "$TERM" in screen*|tmux*) ;; *) terminal=${TERM_PROGRAM:-} ;; esac
  fi
  case "$terminal" in
    WezTerm)
      if has wezterm && wezterm imgcat --width 22 --height 11 "$mascot_png" 2>/dev/null; then printf '\n'; return; fi ;;
    iTerm.app)
      # A full PNG can exceed a terminal control sequence. iTerm2 3.5+ accepts
      # chunks; the image bytes travel via stdin, never in a command argument.
      if has base64 && awk -v v="${TERM_PROGRAM_VERSION:-}" 'BEGIN {split(v,a,"."); exit !(a[1]+0>3 || (a[1]+0==3 && a[2]+0>=5))}'; then
        if base64 < "$mascot_png" 2>/dev/null | LC_ALL=C awk '
          NR==1 {printf "\033]1337;MultipartFile=inline=1;width=22;height=11;preserveAspectRatio=1\007"}
          {sub(/\r$/,""); buf=buf $0; while(length(buf)>=32768) {printf "\033]1337;FilePart=%s\007",substr(buf,1,32768); buf=substr(buf,32769)}}
          END {if (!NR) exit 1; if (length(buf)) printf "\033]1337;FilePart=%s\007",buf; printf "\033]1337;FileEnd\007\n"}'
        then return; fi
      fi ;;
  esac
  if [ -n "$mascot_text" ]; then
    gold= pixel='#'
    if [ -n "$accent" ]; then
      gold=$(printf '\033[33m')
      case "${LC_ALL:-${LC_CTYPE:-${LANG:-}}}" in *UTF-8*|*UTF8*|*utf-8*|*utf8*) pixel='█' ;; esac
    fi
    LC_ALL=C awk -v gold="$gold" -v reset="$normal" -v pixel="$pixel" '{sub(/\r$/,""); if ($0 ~ /^[ #]*$/) {gsub(/#/,pixel); print gold $0 reset}}' "$mascot_text" || :
  fi
  return 0
}
help() {
  cat <<'HELP'
  Local Studio for macOS and Linux

  sh install.sh             Install Docker if needed, build Studio and open it
  sh install.sh start       Start Studio with the existing data
  sh install.sh shortcut    Create a Buma AI desktop launcher for this folder
  sh install.sh launch      Start from the desktop launcher with Buma progress
  sh install.sh stop        Stop Studio and keep its data (also: off)
  sh install.sh restart     Restart Studio
  sh install.sh status      Show service health and its local address
  sh install.sh logs        Show the last 100 lines from Studio
  sh install.sh help        Show these commands

  Set STUDIO_PORT in .env beside compose.yaml to choose a host port.
  BMAI_NO_BROWSER=1 prints the URL without opening a browser.
  BMAI_NO_SHORTCUT=1 skips the automatic desktop shortcut.
  BMAI_WAIT_SECONDS sets the readiness timeout in seconds (default 120).
HELP
}
case "$action" in
  help) help; exit 0 ;;
  install|start|restart|launch) can_start=yes ;;
  shortcut) can_start=no ;;
  stop|status|logs) can_start=no ;;
  *) printf 'Unknown command. Run sh install.sh help.\n' >&2; exit 2 ;;
esac

case "$0" in
  */*) script=$0 ;;
  *) if [ -f "./$0" ]; then script=./$0; else script=$(command -v "$0") || fail 'Cannot locate the installer.'; fi ;;
esac
case "$script" in /*) ;; *) script=$PWD/$script ;; esac
while [ -L "$script" ]; do
  link=$(readlink "$script") || fail 'Cannot resolve the installer link.'
  case "$link" in /*) script=$link ;; *) script=${script%/*}/$link ;; esac
done
root=$(CDPATH= cd -P "$(dirname "$script")" && pwd) || fail 'Cannot locate the installation folder.'
cd "$root"
if [ "$action" = install ]; then show_mascot; fi
app_project= app_container=
if [ "$action" = launch ] && [ -f studio-project ] && [ ! -f compose.yaml ]; then
  IFS= read -r app_project < studio-project
  case "$app_project" in ""|*[!a-z0-9_.-]*) fail 'Invalid desktop shortcut.' ;; esac
else
  [ -f compose.yaml ] || fail 'Place install.sh beside the Studio compose.yaml in the Studio folder.'
fi
wait_seconds=${BMAI_WAIT_SECONDS:-120}
case "$wait_seconds" in ''|0*|*[!0-9]*|????*) fail 'Use 1–999 for BMAI_WAIT_SECONDS.' ;; esac

os=$(uname -s)
uid=$(id -u)
assets=$root/studio/scripts
if [ ! -f "$assets/buma-setup.html" ]; then assets=$root/scripts; fi
make_shortcut() { /bin/sh "$assets/buma-shortcut.sh" "$root"; }
if [ "$action" = shortcut ]; then make_shortcut; exit 0; fi
progress_page=index.html
if [ "$action" = launch ]; then progress_page=launch.html; fi
engine= endpoint= desktop= standalone= elevated=no work= volume= engine_deadline= read_deadline=
docker_docs=https://docs.docker.com/engine/install/
mac_docs=https://docs.docker.com/desktop/setup/install/mac-install/

progress_dir= progress_stage=
write_progress() {
  [ -n "$progress_dir" ] || return 0
  progress_stage=$1
  # Nothing from Docker logs, the host environment or the user's projects enters the page.
  if ! (umask 077; printf ':root{--stage:%s;--studio:"%s"}\n' "$1" "${2:-}" > "$progress_dir/next.css" &&
    mv "$progress_dir/next.css" "$progress_dir/status.css"); then progress_dir=; fi
}
show_progress() {
  { [ "$action" = launch ] || { [ "$action" = install ] && [ -t 1 ]; }; } &&
    [ "${BMAI_NO_BROWSER:-}" != 1 ] &&
    [ -z "${CI:-}${SSH_CONNECTION:-}" ] || return 0
  case "$os" in
    Darwin) has open || return 0 ;;
    Linux) [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && has xdg-open || return 0 ;;
    *) return 0 ;;
  esac
  [ -r "$assets/buma-setup.html" ] && [ -f "$assets/buma.png" ] || return 0
  progress_dir=$(mktemp -d "${TMPDIR:-/tmp}/buma-setup.XXXXXXXX") || return 0
  if ! cp "$assets/buma-setup.html" "$progress_dir/$progress_page" ||
     ! cp "$assets/buma.png" "$progress_dir/buma.png"; then progress_dir=; return 0; fi
  write_progress docker
  if [ -n "$progress_dir" ]; then
    if [ "$os" = Darwin ]; then open "$progress_dir/$progress_page" >/dev/null 2>&1 || progress_dir=
    else xdg-open "$progress_dir/$progress_page" </dev/null >/dev/null 2>&1 & fi
  fi
}
cleanup() {
  if [ "$progress_stage" != ready ]; then write_progress failed; fi
  [ -n "$work" ] || return 0
  if [ -n "$volume" ] && ! hdiutil detach "$volume" >/dev/null 2>&1; then
    printf '%s\n' 'The temporary Docker installer disk is still mounted. Eject it in Finder.' >&2
    return 0
  fi
  rm -rf "$work"
}
trap cleanup 0
trap 'exit 130' INT
trap 'exit 143' TERM
trap 'exit 129' HUP
temporary() {
  if [ -z "$work" ]; then
    work=$(mktemp -d "${TMPDIR:-/tmp}/buatan-installer.XXXXXXXX") || fail 'Cannot create a private temporary folder.'
  fi
}
admin() {
  [ "$action" != launch ] || fail 'Docker requires administrator permission. Run sh ./install.sh start from Terminal.'
  if [ "$uid" = 0 ]; then "$@"; else
    has sudo || fail 'Ask a system administrator to install or start Docker, then run sh install.sh start.'
    sudo -- "$@"
  fi
}
download() {
  curl --fail --location --silent --show-error --retry 2 --connect-timeout 15 \
    --proto '=https' --proto-redir '=https' --tlsv1.2 --output "$2" "$1"
}
find_desktop() {
  desktop=
  for app in "/Applications/Docker.app" "${HOME:-}/Applications/Docker.app"; do
    if [ -x "$app/Contents/Resources/bin/docker" ]; then desktop=$app; break; fi
  done
}
find_engine() {
  engine=$(command -v docker 2>/dev/null || :)
  if [ "$os" = Darwin ]; then
    find_desktop
    if [ -z "$engine" ] && [ -n "$desktop" ]; then engine="$desktop/Contents/Resources/bin/docker"; fi
    if [ -z "$engine" ] && [ -x "${HOME:-}/.docker/bin/docker" ]; then engine="$HOME/.docker/bin/docker"; fi
  fi
}
install_mac() {
  [ "$action" != launch ] || fail 'Run sh ./install.sh from Terminal to install Docker.'
  [ "$uid" != 0 ] || fail "Run this installer as the signed-in Mac user so Docker Desktop can show its setup window. $mac_docs"
  brew_bin=$(command -v brew 2>/dev/null || :)
  if [ -z "$brew_bin" ]; then
    for candidate in /opt/homebrew/bin/brew /usr/local/bin/brew; do
      if [ -x "$candidate" ]; then brew_bin=$candidate; break; fi
    done
  fi
  if [ -n "$brew_bin" ]; then
    say 'Memasang Docker Desktop / Installing Docker Desktop with Homebrew.'
    say 'macOS mungkin meminta kata laluan anda. / macOS may ask for your password.'
    "$brew_bin" install --cask docker-desktop || fail "Homebrew could not install Docker Desktop. $mac_docs"
  else
    arch=$(uname -m)
    case "$arch" in
      arm64) arch=arm64 ;;
      x86_64) if [ "$(sysctl -n sysctl.proc_translated 2>/dev/null || :)" = 1 ]; then arch=arm64; else arch=amd64; fi ;;
      *) fail "Docker Desktop requires an Intel or Apple silicon Mac. $mac_docs" ;;
    esac
    temporary
    say 'Memuat turun dan mengesahkan Docker Desktop. / Downloading Docker Desktop from Docker and verifying its macOS signature.'
    download "https://desktop.docker.com/mac/main/$arch/Docker.dmg" "$work/Docker.dmg" || fail "Docker Desktop download failed. $mac_docs"
    mkdir "$work/disk"
    hdiutil attach -readonly -nobrowse -mountpoint "$work/disk" "$work/Docker.dmg" >/dev/null || fail 'macOS could not mount the Docker disk image.'
    volume=$work/disk
    app=$volume/Docker.app
    codesign --verify --deep --strict -R='anchor apple generic and certificate leaf[subject.OU] = "9BNSXJN65R" and identifier "com.docker.docker"' "$app" &&
      spctl --assess --type execute "$app" || fail 'macOS could not verify Docker Inc. as the publisher. Download a new installer from Docker.'
    say 'Installing the verified application. macOS may ask for your password.'
    admin "$app/Contents/MacOS/install" || fail "Docker Desktop installation did not finish. $mac_docs"
  fi
  find_engine
  [ -n "$engine" ] || fail "Open Docker Desktop, finish setup, then rerun sh install.sh start. $mac_docs"
}
release_field() {
  # Read only data from the system release file; never execute its contents.
  awk -F= -v key="$1" '$1==key {v=substr($0,index($0,"=")+1);gsub(/^"|"$/,"",v);print v;exit}' /etc/os-release 2>/dev/null || :
}
verify_key() {
  mkdir -p "$work/keycheck"
  chmod 700 "$work/keycheck"
  gpg_bin=$(command -v gpg 2>/dev/null || command -v gpg2) || fail 'Install GnuPG to verify Docker’s package signing key.'
  "$gpg_bin" --batch --homedir "$work/keycheck" --with-colons --show-keys "$1" > "$work/key-info" ||
    fail 'The Docker repository signing key could not be read.'
  fingerprint=$(awk -F: '$1=="pub"{p=1} $1=="fpr"&&p{print $10;p=0}' "$work/key-info")
  [ "$fingerprint" = "$2" ] || fail 'The Docker repository signing key has an unexpected fingerprint. Check Docker’s installation documentation.'
}
apt_install() {
  distro=$1; parts=$2
  codename=$(release_field VERSION_CODENAME)
  case "$codename" in ''|*[!a-z0-9_-]*) fail "Cannot identify this Linux release. Follow $docker_docs then run sh install.sh start." ;; esac
  admin apt-get update
  if [ "$parts" = compose ] && dpkg-query -W -f='${db:Status-Status}' docker.io 2>/dev/null | grep -qx installed; then
    if apt-cache show docker-compose-v2 >/dev/null 2>&1; then admin apt-get --no-remove -y install docker-compose-v2; return; fi
    if apt-cache show docker-compose 2>/dev/null | grep -Eq '^Version: ([0-9]+:)?[2-9][0-9]*\.'; then
      admin apt-get --no-remove -y install docker-compose; return
    fi
  fi
  if ! apt-cache show docker-compose-plugin >/dev/null 2>&1 || { [ "$parts" = all ] && ! apt-cache show docker-ce >/dev/null 2>&1; }; then
    admin apt-get --no-remove -y install ca-certificates curl gnupg
    temporary
    download "https://download.docker.com/linux/$distro/gpg" "$work/docker.asc"
    verify_key "$work/docker.asc" 9DC858229FC7DD38854AE2D88D81803C0EBFCD88
    arch=$(dpkg --print-architecture)
    case "$arch" in ''|*[!a-z0-9_-]*) fail 'The package manager reported an invalid CPU architecture.' ;; esac
    printf '%s\n' 'Types: deb' "URIs: https://download.docker.com/linux/$distro" "Suites: $codename" \
      'Components: stable' "Architectures: $arch" 'Signed-By: /etc/apt/keyrings/docker.asc' > "$work/docker.sources"
    if [ -e /etc/apt/sources.list.d/docker.sources ] || [ -e /etc/apt/sources.list.d/docker.list ]; then
      fail "An existing Docker apt source has no usable package for this release. Check it using https://docs.docker.com/engine/install/$distro/ and retry."
    fi
    admin install -d -m 0755 /etc/apt/keyrings
    admin install -m 0644 "$work/docker.asc" /etc/apt/keyrings/docker.asc
    admin install -m 0644 "$work/docker.sources" /etc/apt/sources.list.d/docker.sources
    admin apt-get update
  fi
  if [ "$parts" = compose ]; then admin apt-get --no-remove -y install docker-compose-plugin
  else admin apt-get --no-remove -y install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; fi
}
rpm_install() {
  repo=$1; parts=$2
  if [ ! -f /etc/yum.repos.d/docker-ce.repo ]; then
    has curl || admin dnf -y install curl
    if ! has gpg && ! has gpg2; then admin dnf -y install gnupg2; fi
    temporary
    download "https://download.docker.com/linux/$repo/gpg" "$work/docker.gpg"
    verify_key "$work/docker.gpg" 060A61C51B558A7F742B77AAC52FEB6B621E9F35
    download "https://download.docker.com/linux/$repo/docker-ce.repo" "$work/docker-ce.repo"
    admin rpm --import "$work/docker.gpg"
    admin install -m 0644 "$work/docker-ce.repo" /etc/yum.repos.d/docker-ce.repo
  fi
  if [ "$parts" = compose ]; then admin dnf -y --setopt=gpgcheck=1 install docker-compose-plugin
  else admin dnf -y --setopt=gpgcheck=1 install docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin; fi
}
install_linux() {
  [ "$action" != launch ] || fail 'Run sh ./install.sh from Terminal to install Docker.'
  distribution=$(release_field ID)
  say 'Memasang komponen Docker / Installing the missing Docker components with the system package manager.'
  say 'Kebenaran pentadbir mungkin diperlukan. / It may request administrator permission.'
  case "$distribution" in
    ubuntu|debian) apt_install "$distribution" "$1" ;;
    fedora|centos|rhel) rpm_install "$distribution" "$1" ;;
    rocky) rpm_install rhel "$1" ;; almalinux) rpm_install alma "$1" ;; ol) rpm_install oracle "$1" ;;
    arch)
      if [ "$1" = compose ]; then admin pacman -S --needed --noconfirm docker-compose
      else admin pacman -S --needed --noconfirm docker docker-compose docker-buildx; fi ;;
    alpine)
      if [ "$1" = compose ]; then admin apk add docker-cli-compose
      else admin apk add docker docker-cli-compose docker-cli-buildx; fi ;;
    *) fail "Automatic Docker installation is unavailable for this distribution. Install Docker Engine and Compose using $docker_docs then run sh install.sh start." ;;
  esac
}

local_endpoint() {
  case "$1" in
    unix:///*) ;;
    tcp://127.0.0.1:*|tcp://localhost:*|tcp://\[::1\]:*)
      case "$1" in
        tcp://127.0.0.1:*) tcp_port=${1#tcp://127.0.0.1:} ;;
        tcp://localhost:*) tcp_port=${1#tcp://localhost:} ;;
        *) tcp_port=${1#tcp://\[::1\]:} ;;
      esac
      case "$tcp_port" in ''|*[!0-9]*|??????*) fail 'Select a local Docker endpoint with a valid port.' ;; esac
      [ "$tcp_port" -gt 0 ] && [ "$tcp_port" -le 65535 ] || fail 'Select a local Docker endpoint with a valid port.' ;;
    *) fail 'The selected Docker endpoint is remote. Select a local Docker context for this computer, then rerun the installer.' ;;
  esac
}
select_endpoint() {
  if [ -n "${DOCKER_CONTEXT:-}" ] || [ -z "${DOCKER_HOST:-}" ]; then
    context=$("$engine" context show 2>/dev/null) &&
      endpoint=$("$engine" context inspect --format '{{.Endpoints.docker.Host}}' "$context" 2>/dev/null) ||
      fail 'The selected Docker context is unavailable. Select a working local context and retry.'
  else endpoint=$DOCKER_HOST; fi
  local_endpoint "$endpoint"
}
# Each local probe has its own deadline, even when a Docker socket accepts a
# connection but stops responding. This works without GNU timeout on macOS.
bounded() {
  bound=$1
  shift
  if has timeout; then timeout -k 1 "$bound" "$@"; return; fi
  "$@" &
  command_pid=$!
  (sleep "$bound"; kill -TERM "$command_pid" 2>/dev/null || exit 0; sleep 1; kill -KILL "$command_pid" 2>/dev/null || :) </dev/null >/dev/null 2>&1 &
  clock_pid=$!
  probe_status=0
  wait "$command_pid" 2>/dev/null || probe_status=$?
  kill "$clock_pid" 2>/dev/null || :
  wait "$clock_pid" 2>/dev/null || :
  return "$probe_status"
}
read_budget() {
  left=$(( $1 - $(date +%s) ))
  [ "$left" -gt 0 ] || return 1
  if [ "$left" -gt 4 ]; then printf '4\n'; else printf '%s\n' "$left"; fi
}
probe() {
  seconds=4
  if [ -n "${engine_deadline:-}" ]; then seconds=$(read_budget "$engine_deadline") || return 1; fi
  bounded "$seconds" "$@" >/dev/null 2>&1
}
user_ready() { probe "$engine" info --format '{{.ServerVersion}}'; }
root_ready() { probe sudo -n -- docker --host "$endpoint" info --format '{{.ServerVersion}}'; }
allow_root_probe=no
authorize_socket() {
  # Only the system daemon can be retried with sudo. Keep rootless and custom contexts intact.
  case "$endpoint" in unix:///var/run/docker.sock|unix:///run/docker.sock) ;; *) return 0 ;; esac
  socket=${endpoint#unix://}
  if [ "$uid" != 0 ] && [ -S "$socket" ] && [ ! -w "$socket" ] && has sudo; then
    [ "$action" != launch ] || fail 'Run sh ./install.sh start from Terminal to request Docker access.'
    say 'Docker’s system socket needs administrator permission for this account.'
    sudo -v || fail 'Docker permission was declined. Ask your administrator for Docker access and rerun this command.'
    allow_root_probe=yes
  fi
}
engine_ready() {
  if user_ready; then elevated=no; return 0; fi
  if [ "$allow_root_probe" = yes ] && root_ready; then elevated=yes; return 0; fi
  return 1
}
start_daemon() {
  case "$os" in
    Darwin)
      case "$endpoint" in unix:///var/run/docker.sock|unix:///run/docker.sock|unix://*/.docker/run/docker.sock) ;;
        *) fail 'Start the engine for your selected local Docker context, then run sh install.sh start.' ;; esac
      [ "$uid" != 0 ] || fail 'Open Docker Desktop as your signed-in macOS user, then run sh install.sh start.'
      if [ -z "$desktop" ]; then install_mac; fi
      say 'Starting Docker Desktop. Review any first-run agreement and macOS permission prompts in its window.'
      open -a "${desktop:-Docker}" || fail "Open Docker Desktop, finish its first-run setup and retry. $mac_docs"
      ;;
    Linux)
      case "$endpoint" in
        unix://*/.docker/desktop/docker.sock)
          systemctl --user start --no-block docker-desktop || fail 'Start Docker Desktop in your desktop session, then retry.' ;;
        unix:///run/user/*/docker.sock)
          systemctl --user start --no-block docker || fail 'Start Docker in your rootless user session, then retry.' ;;
        unix:///var/run/docker.sock|unix:///run/docker.sock)
          if ! has dockerd && [ ! -e /usr/lib/systemd/system/docker.service ] && [ ! -e /lib/systemd/system/docker.service ] && [ ! -e /etc/init.d/docker ]; then
            install_linux all
            find_engine
          fi
          say 'Starting the local Docker Engine.'
          if has systemctl && [ -d /run/systemd/system ]; then admin systemctl start --no-block docker
          elif has rc-service; then admin rc-service docker start
          elif has service; then admin service docker start
          else fail "Start Docker through the host's service manager, then run sh install.sh start. $docker_docs"; fi
          if [ "$uid" != 0 ] && has sudo; then allow_root_probe=yes; fi ;;
        *) fail 'Start the engine for your selected local Docker context, then run sh install.sh start.' ;;
      esac ;;
    *) fail "Start the engine for your local Docker context. $docker_docs" ;;
  esac
}
docker_external() {
  if [ -n "${read_deadline:-}" ]; then
    seconds=$(read_budget "$read_deadline") || return 124
    bounded "$seconds" "$@"
  else "$@"; fi
}
docker_cmd() {
  if [ "$elevated" = yes ]; then
    if [ -n "$preserve" ]; then docker_external sudo "--preserve-env=$preserve" -- docker --host "$endpoint" "$@"
    else docker_external sudo -- docker --host "$endpoint" "$@"; fi
  else docker_external "$engine" "$@"; fi
}
find_compose() {
  standalone=
  if docker_cmd compose version >/dev/null 2>&1; then return 0; fi
  # Desktop also ships its signed Compose executable for installations without CLI plugin links.
  if [ -n "$desktop" ] && [ -x "$desktop/Contents/Resources/cli-plugins/docker-compose" ]; then
    standalone=$desktop/Contents/Resources/cli-plugins/docker-compose
  elif [ "$elevated" = no ]; then standalone=$(command -v docker-compose 2>/dev/null || :); fi
  if [ -n "$standalone" ]; then
    compose_version=$("$standalone" version --short 2>/dev/null || :)
    case "${compose_version#v}" in [2-9].*|[1-9][0-9]*.*) return 0 ;; esac
  fi
  standalone=
  return 1
}
compose() {
  if [ -n "$standalone" ]; then docker_external "$standalone" -f "$root/compose.yaml" "$@"
  else docker_cmd compose -f "$root/compose.yaml" "$@"; fi
}
prepare() {
  if [ -n "${DOCKER_HOST:-}" ] && [ -z "${DOCKER_CONTEXT:-}" ]; then local_endpoint "$DOCKER_HOST"; fi
  find_engine
  if [ -z "$engine" ]; then
    [ "$can_start" = yes ] || fail 'Docker is not installed. Run sh install.sh install first.'
    case "$os" in Darwin) install_mac ;; Linux) install_linux all ;; *) fail "Install Docker with Compose for this host. $docker_docs" ;; esac
    find_engine
    [ -n "$engine" ] || fail 'The package manager finished without a usable Docker CLI. Check its output, then rerun the installer.'
  fi
  select_endpoint
  if ! user_ready; then
    authorize_socket
    if ! engine_ready; then
      [ "$can_start" = yes ] || fail 'Docker is stopped or inaccessible. Run sh install.sh start to start the local engine.'
      start_daemon
      say "Waiting up to $wait_seconds seconds for the Docker engine."
      engine_deadline=$(( $(date +%s) + wait_seconds ))
      while ! engine_ready; do
        if [ "$(date +%s)" -ge "$engine_deadline" ]; then
          fail 'Docker is still unavailable. Finish Desktop setup or check your Docker service and permissions, then run sh install.sh start.'
        fi
        sleep 1
      done
    fi
  fi
  preserve=
  if [ "$elevated" = yes ]; then
    for var in COMPOSE_PROJECT_NAME STUDIO_PORT STUDIO_SECRET PUBLIC_ORIGIN PROVIDER_ORIGINS AI_BASE_URL AI_MODELS AI_API_KEY; do
      if printenv "$var" >/dev/null; then preserve=${preserve:+$preserve,}$var; fi
    done
  fi
  if [ -n "$app_project" ]; then return 0; fi
  if ! find_compose; then
    [ "$can_start" = yes ] || fail 'Docker Compose v2 or newer is required. Run sh install.sh install.'
    case "$os" in Linux) install_linux compose ;; Darwin) if [ -z "$desktop" ]; then install_mac; fi ;;
      *) fail "Install Docker Compose for this host. $docker_docs" ;; esac
    find_compose || fail 'Docker Compose v2 or newer is unavailable. Finish its installation and retry.'
  fi
}
published_url() {
  if [ -n "$app_container" ]; then binding=$(docker_cmd port "$app_container" 4173/tcp) || return 1
  else binding=$(compose port studio 4173) || return 1; fi
  printf '%s\n' "$binding" | awk '
    /^(127\.0\.0\.1|0\.0\.0\.0|\[::1\]|\[::\]):[0-9]+$/ {
      port=$0; sub(/^.*:/,"",port)
      if (port+0>0 && port+0<=65535) {host=(substr($0,1,1)=="[" ? "[::1]" : "127.0.0.1"); print "http://" host ":" port "/"; found=1; exit}
    } END {if(!found)exit 1}'
}
container_state() {
  container=$app_container
  if [ -z "$container" ]; then container=$(compose ps --all --quiet studio) || return 1; fi
  if [ -z "$container" ]; then printf 'absent\n'; return 0; fi
  docker_cmd inspect --format '{{.State.Status}} {{if .State.Health}}{{.State.Health.Status}}{{end}}' "$container"
}
ready_url() {
  deadline=$(( $(date +%s) + wait_seconds ))
  read_deadline=$deadline
  while :; do
    state=$(container_state) || {
      if [ "$(date +%s)" -ge "$deadline" ]; then fail 'Studio has not become ready. Run sh install.sh status or sh install.sh logs for details.'; fi
      fail 'Cannot read the Studio container state. Run sh install.sh logs for details.'
    }
    case "$state" in
      'running healthy') published_url || fail 'Studio is healthy but its local port mapping is unavailable.'; return ;;
      'running ')
        if url=$(published_url) && has curl && docker_external curl --noproxy '*' -fsS -o /dev/null --connect-timeout 1 --max-time 3 "$url" 2>/dev/null; then printf '%s\n' "$url"; return; fi ;;
      *' unhealthy'|exited*|dead*) fail 'Studio failed its health check or exited. Run sh install.sh logs for details.' ;;
    esac
    if [ "$(date +%s)" -ge "$deadline" ]; then fail 'Studio has not become ready. Run sh install.sh status or sh install.sh logs for details.'; fi
    sleep 1
  done
}
open_browser() {
  [ "$action" != restart ] && { [ -t 1 ] || [ "$action" = launch ]; } && [ "${BMAI_NO_BROWSER:-}" != 1 ] &&
    [ -z "${CI:-}" ] && [ -z "${SSH_CONNECTION:-}" ] || return 0
  case "$os" in
    Darwin) open "$1" >/dev/null 2>&1 || : ;;
    Linux) if [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ] && has xdg-open; then xdg-open "$1" </dev/null >/dev/null 2>&1 & fi ;;
  esac
}
show_progress
prepare
case "$action" in
  install|start|restart|launch)
    if [ "$action" = restart ]; then say 'Memulakan semula Studio / Restarting Studio.'; compose stop studio; fi
    write_progress build
    if [ "$action" = install ]; then say 'Membina dan memulakan Studio / Building and starting Studio.'; compose up --build -d studio
    elif [ -n "$app_project" ]; then
      app_container=$(docker_cmd ps -aq --filter "label=com.docker.compose.project=$app_project" \
        --filter "label=com.docker.compose.service=studio" --filter "label=com.docker.compose.oneoff=False")
      case "$app_container" in ""|*[!a-f0-9]*) fail 'No unique installed Studio. Run sh ./install.sh start in its folder.' ;; esac
      docker_cmd start "$app_container"
    elif [ "$action" = launch ]; then compose up -d --no-recreate studio
    else say 'Memulakan Studio / Starting Studio.'; compose up -d studio; fi
    write_progress health
    say "Checking Studio health for up to $wait_seconds seconds."
    url=$(ready_url) || exit 1
    printf '\n%sStudio sedia / Studio is ready%s\n  %s\n\n' "$accent" "$normal" "$url"
    say 'Hentikan / Stop    sh install.sh stop'
    say 'Mulakan / Start    sh install.sh start'
    if [ "$action" = install ] && [ -n "$progress_dir" ] && [ "${BMAI_NO_SHORTCUT:-}" != 1 ]; then
      make_shortcut || say 'Studio is ready. To add a desktop launcher later, run sh ./install.sh shortcut.'
    fi
    write_progress ready "$url"
    if [ -z "$progress_dir" ]; then open_browser "$url"; fi ;;
  stop) compose stop studio; say 'Studio telah dihentikan / Studio is stopped.'; say 'Data projek disimpan. / Project data remains in the existing Docker volume.' ;;
  logs) compose logs --tail 100 studio ;;
  status)
    state=$(container_state)
    if [ "$state" != absent ]; then say "Studio: $state"; fi
    case "$state" in 'running healthy') url=$(published_url) || fail 'Studio is healthy but its local port mapping is unavailable.'; say "$url" ;;
      absent) say 'Studio has not been created. Run sh install.sh install.' ;; esac ;;
esac
