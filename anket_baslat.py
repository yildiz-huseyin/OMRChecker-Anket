import os
import subprocess
import sys
from pathlib import Path
from anket_excel import convert_omr_csv_to_excel


def main():
    print("=" * 55)
    print("  ANONİM ANKET & TEST OPTİK OKUYUCU (TÜRKÇE)")
    print("=" * 55)

    default_dir = "samples/sample1"
    girdi = input(f"Fotoğrafların bulunduğu klasör [{default_dir}]: ").strip() or default_dir
    if not Path(girdi).exists():
        print(f"Hata: '{girdi}' klasörü bulunamadı.")
        sys.exit(1)

    cikti_xlsx = input("Oluşturulacak Excel dosya adı [anket_sonuclari.xlsx]: ").strip() or "anket_sonuclari.xlsx"

    print("\n[1/2] Optik formlar OpenCV ile okunuyor...")
    res = subprocess.run([sys.executable, "main.py", "-i", girdi], check=False)
    if res.returncode != 0:
        print("Okuma sırasında bir hata oluştu.")
        sys.exit(res.returncode)

    csv_candidates = list(Path("outputs").rglob("Results*.csv"))
    if not csv_candidates:
        print("Uyarı: Çıktı CSV dosyası bulunamadı.")
        sys.exit(1)

    latest_csv = max(csv_candidates, key=lambda p: p.stat().st_mtime)
    print(f"\n[2/2] Anonim Excel raporu hazırlanıyor ({latest_csv})...")
    convert_omr_csv_to_excel(str(latest_csv), cikti_xlsx)
    print(f"\nTamamlandı! Sonuç dosyanız: {os.path.abspath(cikti_xlsx)}")


if __name__ == "__main__":
    main()
