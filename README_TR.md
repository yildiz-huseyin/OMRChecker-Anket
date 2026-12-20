# Anonim Anket & Test Optik Okuyucu (OMRChecker Türkçe Sürüm)

Bu proje, açık kaynaklı **OMRChecker** motorunun anonim anketler ve testler için Türkçe ve Excel çıktılı olarak özelleştirilmiş sürümüdür.

## Özellikler
- **Tamamen Anonim:** Katılımcı adı, dosya yolu veya kişisel veri Excel'e aktarılmaz (`Form #1, #2...`).
- **Demografik Alanlar:** `anket_template.json` içinde **Cinsiyet** ve **Yaş Grubu** alanları hazırdır.
- **Otomatik Excel (.xlsx) Raporu:** Ham veriler ve soru bazlı yüzde dağılımları tek komutla Excel'e aktarılır.
- **Android / Mobil Kullanım:**
  - Android telefonunuzdan doğrudan tarama ve APK kullanımı için web/Capacitor tabanlı `yildiz-huseyin/anket-optik-okuyucu` reposundaki GitHub Actions APK derleyicisini kullanabilirsiniz.
  - Bilgisayarda toplu yüksek hızlı OpenCV taraması için bu klasördeki `anket_baslat.py` dosyasını çalıştırabilirsiniz.

## Hızlı Başlangıç (Bilgisayar)
```powershell
pip install -r requirements.txt openpyxl pandas
python anket_baslat.py
```
