#!/bin/sh
# Called by the source and portable installers. Never replace an existing shortcut.
set -eu
umask 077
root=${1:?Studio folder required}
assets=${0%/*}
[ -f "$root/install.sh" ] && [ -r "$assets/buma.png" ] || exit 1
case "$root" in *[[:cntrl:]]*) echo "Use a folder name without control characters." >&2; exit 1 ;; esac
case "${HOME:-}" in /*) ;; *) echo 'Missing home folder.' >&2; exit 1 ;; esac
existing() { printf 'Already exists, kept unchanged: %s\n' "$1"; }
created() { printf 'Pintasan / Shortcut: %s\n' "$1"; }

mac_app() {
  bundle="$HOME/Desktop/Buma AI.app"
  if [ -e "$bundle" ] || [ -L "$bundle" ]; then existing "$bundle"; return; fi
  [ -r "$assets/buma.icns" ] || exit 1
  # Only the Compose project name goes into the app. The launcher can start
  # the installed service even when macOS protects the original source folder.
  cli=$(command -v docker || :)
  if [ -z "$cli" ]; then
    for file in "$HOME/.docker/bin/docker" "/Applications/Docker.app/Contents/Resources/bin/docker" "$HOME/Applications/Docker.app/Contents/Resources/bin/docker"; do
      if [ -x "$file" ]; then cli=$file; break; fi
    done
  fi
  [ -n "$cli" ] || { echo 'Docker is required for the desktop launcher.' >&2; exit 1; }
  project=$("$cli" compose -f "$root/compose.yaml" config --no-interpolate |
    awk '/^name: [a-z0-9][a-z0-9_.-]*$/ {print $2}')
  case "$project" in ""|*[!a-z0-9_.-]*) echo 'Cannot identify the installed Compose project.' >&2; exit 1 ;; esac
  mkdir "$bundle"
  contents="$bundle/Contents"
  mkdir "$contents" "$contents/MacOS" "$contents/Resources"
  cp "$assets/buma.icns" "$contents/Resources/Buma.icns"
  mkdir "$contents/Resources/scripts"
  cp "$assets/buma-setup.html" "$assets/buma.png" "$contents/Resources/scripts/"
  cp "$root/install.sh" "$contents/Resources/install.sh"
  printf '%s\n' "$project" > "$contents/Resources/studio-project"
  cat > "$contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDisplayName</key><string>Buma AI</string>
  <key>CFBundleName</key><string>Buma AI</string>
  <key>CFBundleIdentifier</key><string>com.haxhim.buma.studio</string>
  <key>CFBundleExecutable</key><string>Buma</string>
  <key>CFBundleIconFile</key><string>Buma.icns</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleVersion</key><string>1</string>
</dict>
</plist>
PLIST
  cat > "$contents/MacOS/Buma" <<'MAC'
#!/bin/sh
set -eu
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:/usr/local/bin:/opt/homebrew/bin:$HOME/.docker/bin"
cd "${0%/*}/../Resources"
exec /bin/sh ./install.sh launch
MAC
  chmod 700 "$contents/MacOS/Buma"
  created "$bundle"
}

# Desktop Entry strings unescape twice in Exec, once in Icon. A field code
# starts with a percent sign. The executable never evaluates the path as code.
desktop_path() {
  LC_ALL=C awk -v kind="$1" 'BEGIN {
    s=ENVIRON["BUMA_PATH"]
    for (i=1;i<=length(s);i++) {
      c=substr(s,i,1)
      if (kind=="exec" && c=="%") printf "%%"
      if (kind=="exec" && (c=="\\" || c=="\"" || c=="$" || c=="`")) printf "\\\\"
      if (c=="\\") printf "\\"
      printf "%s",c
    }
  }'
}
linux_link() {
  file="$1/buma-ai.desktop"
  if [ -e "$file" ] || [ -L "$file" ]; then existing "$file"; return; fi
  (set -C; cat > "$file" <<ENTRY
[Desktop Entry]
Type=Application
Version=1.0
Name=Buma AI
Comment=Start Buma AI Studio and open your browser
Comment[ms]=Mulakan Buma AI Studio dan buka pelayar
Exec=/bin/sh "$command_path" launch
Icon=$icon_path
Terminal=false
Categories=Development;
StartupNotify=false
ENTRY
  )
  chmod 700 "$file"
  created "$file"
}
case "$(uname -s)" in
  Darwin) mac_app ;;
  Linux)
    data=${XDG_DATA_HOME:-"$HOME/.local/share"}
    case "$data" in /*) ;; *) exit 1 ;; esac
    command_path=$(BUMA_PATH="$root/install.sh" desktop_path exec)
    icon_path=$(BUMA_PATH="$assets/buma.png" desktop_path icon)
    mkdir -p "$data/applications"
    linux_link "$data/applications"
    desktop="$HOME/Desktop"
    if command -v xdg-user-dir >/dev/null 2>&1; then
      desktop=$(xdg-user-dir DESKTOP 2>/dev/null || printf '%s' "$desktop")
    fi
    case "$desktop" in
      ""|"$HOME"|"$HOME/") ;;
      /*) if [ -d "$desktop" ]; then linux_link "$desktop"; fi ;;
    esac
    ;;
  *) echo "No desktop shortcut for this system." >&2; exit 1 ;;
esac
