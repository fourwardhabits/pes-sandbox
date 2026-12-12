#!/usr/bin/env bash
# Reproducible Android toolchain setup for S5 (local box only). Pinned versions + checksum verification.
# Installs under ../android-toolchain/ (survives box replacement). No account, no Expo/EAS, $0.
# SDK licenses are accepted LOCALLY only (no account).
# Metrics: the `sdkmanager` wrapper rejects `--no-metrics` ("Unknown option"), so SDK package calls go
# through the Android CLI it wraps, invoked as `android --no-metrics sdk ...` (verified: no new local
# metrics spool files, unlike plain sdkmanager).
set -euo pipefail
T="$(cd "$(dirname "$0")/../.." && pwd)/android-toolchain"
mkdir -p "$T/dl"; cd "$T"

JDK_TGZ="OpenJDK21U-jdk_x64_linux_hotspot_21.0.13.1_2.tar.gz"
JDK_SHA256="bb8a93f9ae6e7a693b2b721e85dbeff26ae1a77447985a8d7afcdd9c7cf6222e"
CMD_ZIP="commandlinetools-linux-17093898_latest.zip"   # cmdline-tools 24.0.0
CMD_SHA1="004febf4fc1c08a429c3a8bb9811ce5b48c69652"

[ -f "dl/$JDK_TGZ" ] || curl -sfL "https://github.com/adoptium/temurin21-binaries/releases/download/jdk-21.0.13.1%2B2/$JDK_TGZ" -o "dl/$JDK_TGZ"
echo "$JDK_SHA256  dl/$JDK_TGZ" | sha256sum -c -
[ -f "dl/$CMD_ZIP" ] || curl -sfL "https://dl.google.com/android/repository/$CMD_ZIP" -o "dl/$CMD_ZIP"
echo "$CMD_SHA1  dl/$CMD_ZIP" | sha1sum -c -

[ -d jdk ] || { tar xzf "dl/$JDK_TGZ"; mv jdk-21* jdk; }
[ -d sdk/cmdline-tools/latest ] || { mkdir -p sdk/cmdline-tools; unzip -q "dl/$CMD_ZIP" -d sdk/cmdline-tools; mv sdk/cmdline-tools/cmdline-tools sdk/cmdline-tools/latest; }

# shellcheck source=/dev/null
. ./env.sh 2>/dev/null || { cat > env.sh <<ENV
export JAVA_HOME=$T/jdk
export ANDROID_HOME=$T/sdk
export ANDROID_SDK_ROOT=$T/sdk
export GRADLE_USER_HOME=$T/gradle-home
export ANDROID_USER_HOME=$T/android-user-home
export PATH=\$JAVA_HOME/bin:\$ANDROID_HOME/cmdline-tools/latest/bin:\$ANDROID_HOME/platform-tools:\$PATH
ENV
. ./env.sh; }

ACLI="$ANDROID_USER_HOME/bin/android-cli"
if [ ! -x "$ACLI" ]; then
  echo "Android CLI not yet unpacked; bootstrapping once via sdkmanager --version"; sdkmanager --version >/dev/null 2>&1 || true
fi
echo "# Local SDK license acceptance only (no account). $(date)" >> license-acceptance.log
(yes || true) | sdkmanager --licenses >> license-acceptance.log 2>&1 || true
"$ACLI" --no-metrics --sdk="$ANDROID_HOME" sdk install "platforms/android-37.0" "build-tools/37.0.0" "platform-tools"
"$ACLI" --no-metrics --sdk="$ANDROID_HOME" sdk list --all >/dev/null
echo "Android toolchain ready at $T"
