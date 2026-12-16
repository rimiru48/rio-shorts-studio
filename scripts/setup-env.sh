#!/usr/bin/env bash
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# 1. System packages: FFmpeg, 3D/WebGL Mesa & Vulkan drivers, Japanese fonts, 7zip, aria2
APT_PACKAGES=(
  ca-certificates
  curl
  ffmpeg
  fontconfig
  fonts-ipafont-gothic
  fonts-ipaexfont-gothic
  fonts-noto-cjk
  fonts-noto-cjk-extra
  fonts-noto-color-emoji
  libdrm2
  libegl1
  libgbm1
  libgl1-mesa-dri
  libgles2
  libvulkan1
  mesa-vulkan-drivers
  xvfb
  7zip
  aria2
)

MISSING_PKGS=()
for pkg in "${APT_PACKAGES[@]}"; do
  if ! dpkg -s "$pkg" >/dev/null 2>&1; then
    MISSING_PKGS+=("$pkg")
  fi
done

if [ "${#MISSING_PKGS[@]}" -gt 0 ]; then
  echo "[env-setup] Installing system packages: ${MISSING_PKGS[*]}"
  sudo apt-get update -y
  DEBIAN_FRONTEND=noninteractive sudo apt-get install -y --no-install-recommends "${MISSING_PKGS[@]}"
fi

# 2. Ensure Chrome or Chromium is available for Playwright 3D MapLibre WebGL rendering
if ! command -v google-chrome >/dev/null 2>&1 \
  && ! command -v google-chrome-stable >/dev/null 2>&1 \
  && ! command -v chromium >/dev/null 2>&1 \
  && ! command -v chromium-browser >/dev/null 2>&1; then
  ARCH="$(uname -m)"
  if [ "$ARCH" = "x86_64" ]; then
    echo "[env-setup] Installing Google Chrome Stable..."
    TMP_DEB="$(mktemp --suffix=.deb)"
    curl -fsSL "https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb" -o "$TMP_DEB"
    sudo apt-get update -y
    DEBIAN_FRONTEND=noninteractive sudo apt-get install -y "$TMP_DEB"
    rm -f "$TMP_DEB"
  else
    sudo apt-get update -y
    DEBIAN_FRONTEND=noninteractive sudo apt-get install -y chromium || DEBIAN_FRONTEND=noninteractive sudo apt-get install -y chromium-browser
  fi
fi

# 3. Install Morisawa BIZ UDPGothic TTFs & Windows/Mac Japanese font aliases for renderer/index.html
FONT_DIR="$HOME/.local/share/fonts/biz-udpgothic"
FONTCONF_DIR="$HOME/.config/fontconfig"
FONT_CHANGED=0
mkdir -p "$FONT_DIR" "$FONTCONF_DIR"

for ttf in BIZUDPGothic-Regular.ttf BIZUDPGothic-Bold.ttf BIZUDGothic-Regular.ttf BIZUDGothic-Bold.ttf; do
  if [ ! -s "$FONT_DIR/$ttf" ]; then
    curl -fsSL "https://raw.githubusercontent.com/googlefonts/morisawa-biz-ud-gothic/main/fonts/ttf/$ttf" -o "$FONT_DIR/$ttf"
    FONT_CHANGED=1
  fi
done

DesiredFontConf="$(cat <<'EOF'
<?xml version="1.0"?>
<!DOCTYPE fontconfig SYSTEM "urn:fontconfig:fonts.dtd">
<fontconfig>
  <alias>
    <family>Yu Gothic UI</family>
    <prefer>
      <family>Noto Sans CJK JP</family>
      <family>BIZ UDPGothic</family>
    </prefer>
  </alias>
  <alias>
    <family>Meiryo</family>
    <prefer>
      <family>Noto Sans CJK JP</family>
      <family>BIZ UDPGothic</family>
    </prefer>
  </alias>
  <alias>
    <family>Hiragino Kaku Gothic ProN</family>
    <prefer>
      <family>Noto Sans CJK JP</family>
      <family>BIZ UDPGothic</family>
    </prefer>
  </alias>
  <alias>
    <family>sans-serif</family>
    <prefer>
      <family>Noto Sans CJK JP</family>
      <family>BIZ UDPGothic</family>
      <family>Noto Color Emoji</family>
    </prefer>
  </alias>
</fontconfig>
EOF
)"

if [ ! -f "$FONTCONF_DIR/fonts.conf" ] || [ "$(cat "$FONTCONF_DIR/fonts.conf")" != "$DesiredFontConf" ]; then
  printf '%s\n' "$DesiredFontConf" > "$FONTCONF_DIR/fonts.conf"
  FONT_CHANGED=1
fi

if [ "$FONT_CHANGED" -eq 1 ]; then
  fc-cache -f
fi

# 4. Install VOICEVOX Engine (Linux CPU) & voicevox-engine helper CLI
VV_VERSION="${VOICEVOX_VERSION:-0.26.2}"
ARCH="$(uname -m)"
if [ "$ARCH" = "aarch64" ] || [ "$ARCH" = "arm64" ]; then
  VV_ARCH="linux-cpu-arm64"
else
  VV_ARCH="linux-cpu-x64"
fi

VV_ROOT="$HOME/.local/share/voicevox"
VV_DIR="$VV_ROOT/$VV_ARCH"
VV_BIN="$VV_DIR/run"

if [ ! -x "$VV_BIN" ]; then
  echo "[env-setup] Downloading VOICEVOX Engine ${VV_VERSION} (${VV_ARCH})..."
  mkdir -p "$VV_ROOT"
  TMP_DIR="$(mktemp -d)"
  ARCHIVE="voicevox_engine-${VV_ARCH}-${VV_VERSION}.7z.001"
  aria2c -x 16 -s 16 -k 1M --console-log-level=warn --summary-interval=0 \
    -d "$TMP_DIR" -o "$ARCHIVE" \
    "https://github.com/VOICEVOX/voicevox_engine/releases/download/${VV_VERSION}/${ARCHIVE}"
  echo "[env-setup] Extracting VOICEVOX Engine..."
  7z x -y "$TMP_DIR/$ARCHIVE" -o"$VV_ROOT" >/dev/null
  rm -rf "$TMP_DIR"
fi

mkdir -p "$HOME/.local/bin"
cat > "$HOME/.local/bin/voicevox-engine" <<EOF
#!/usr/bin/env bash
set -euo pipefail
VV_BIN="\$HOME/.local/share/voicevox/${VV_ARCH}/run"
VV_LOG="\$HOME/.local/share/voicevox/engine.log"
VV_PID="\$HOME/.local/share/voicevox/engine.pid"
HOST="\${VOICEVOX_HOST:-127.0.0.1}"
PORT="\${VOICEVOX_PORT:-50021}"

is_up() {
  curl -fsS --max-time 1 "http://\${HOST}:\${PORT}/version" >/dev/null 2>&1
}

cmd="\${1:-start}"
case "\$cmd" in
  run)
    if is_up; then
      echo "VOICEVOX Engine already listening on http://\${HOST}:\${PORT} (\$(curl -fsS "http://\${HOST}:\${PORT}/version"))"
      exec tail -f /dev/null
    fi
    exec "\$VV_BIN" --host "\$HOST" --port "\$PORT"
    ;;
  start)
    if is_up; then
      echo "VOICEVOX Engine already running at http://\${HOST}:\${PORT} (\$(curl -fsS "http://\${HOST}:\${PORT}/version"))"
      exit 0
    fi
    nohup "\$VV_BIN" --host "\$HOST" --port "\$PORT" >"\$VV_LOG" 2>&1 </dev/null &
    echo \$! > "\$VV_PID"
    for _ in \$(seq 1 60); do
      if is_up; then
        echo "VOICEVOX Engine started at http://\${HOST}:\${PORT} (\$(curl -fsS "http://\${HOST}:\${PORT}/version"))"
        exit 0
      fi
      sleep 0.5
    done
    echo "VOICEVOX Engine failed to respond within 30s." >&2
    tail -n 50 "\$VV_LOG" >&2 || true
    exit 1
    ;;
  stop)
    if [ -f "\$VV_PID" ] && kill -0 "\$(cat "\$VV_PID")" 2>/dev/null; then
      kill "\$(cat "\$VV_PID")" || true
      rm -f "\$VV_PID"
    else
      pkill -f "\$VV_BIN" 2>/dev/null || true
    fi
    ;;
  status)
    if is_up; then
      echo "running (\$(curl -fsS "http://\${HOST}:\${PORT}/version"))"
    else
      echo "stopped"
      exit 1
    fi
    ;;
  *)
    exec "\$VV_BIN" "\$@"
    ;;
esac
EOF
chmod +x "$HOME/.local/bin/voicevox-engine"

# 5. Persist PATH for non-interactive and interactive shells
if [ -f "$HOME/.bashrc" ]; then
  sed -i '/case \$- in/,/esac/d' "$HOME/.bashrc" 2>/dev/null || true
fi
touch "$HOME/.bashrc"
grep -qxF 'export PATH="$HOME/.local/bin:$PATH"' "$HOME/.bashrc" || echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$HOME/.bashrc"

# 6. Install Node.js dependencies for rio-shorts-studio
cd "$REPO_ROOT"
if [ ! -d "$REPO_ROOT/node_modules/playwright-core" ] || [ ! -d "$REPO_ROOT/node_modules/msedge-tts" ]; then
  npm ci --ignore-scripts --no-audit --no-fund || npm install --ignore-scripts --no-audit --no-fund
fi

echo "[env-setup] rio-shorts-studio video production environment is ready."
