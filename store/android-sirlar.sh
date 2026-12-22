#!/usr/bin/env bash
# Kendi bilgisayarında bir kez çalıştır: imza anahtarını üretir ve GitHub sırlarını ekler.
# Gerekenler: Java (keytool) ve GitHub CLI (gh auth login yapılmış).
#   bash store/android-sirlar.sh /indirdigin/google-services.json
set -euo pipefail
repo=ozkurtomer/depo-dolu
services="${1:?Kullanım: bash store/android-sirlar.sh <google-services.json yolu>}"
[ -f "$services" ] || { echo "Dosya yok: $services"; exit 1; }
command -v keytool >/dev/null && command -v gh >/dev/null || { echo "keytool ve gh kurulu olmalı."; exit 1; }
keystore="$HOME/depodolu.jks"
[ -e "$keystore" ] && { echo "$keystore zaten var; üzerine yazmıyorum."; exit 1; }
read -rsp "Anahtar şifresi belirle (en az 6 karakter): " PASS; echo
read -rsp "Şifreyi tekrar yaz: " again; echo
[ "$PASS" = "$again" ] && [ "${#PASS}" -ge 6 ] || { echo "Şifreler uyuşmuyor ya da kısa."; exit 1; }
export PASS
keytool -genkeypair -keystore "$keystore" -alias depodolu -keyalg RSA -keysize 2048 -validity 10000 \
  -storepass:env PASS -keypass:env PASS -dname "CN=Depo Dolu"
base64 < "$keystore" | tr -d '\n' | gh secret set ANDROID_KEYSTORE_BASE64 -R "$repo"
printf '%s' "$PASS" | gh secret set ANDROID_KEYSTORE_PASSWORD -R "$repo"
printf '%s' "$PASS" | gh secret set ANDROID_KEY_PASSWORD -R "$repo"
printf '%s' depodolu | gh secret set ANDROID_KEY_ALIAS -R "$repo"
gh secret set GOOGLE_SERVICES_JSON -R "$repo" < "$services"
echo "Bitti. $keystore dosyasını ve şifreyi güvenli bir yere yedekle."
