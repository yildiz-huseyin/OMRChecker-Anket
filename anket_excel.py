import sys
import pandas as pd


def convert_omr_csv_to_excel(csv_path: str, xlsx_path: str = "anket_sonuclari.xlsx"):
    df = pd.read_csv(csv_path)
    # Anonimleştirme: dosya adı sütunu yerine Form #1, #2... ekle
    df.insert(0, "Form_No", [f"Form #{i + 1}" for i in range(len(df))])
    drop_cols = [c for c in ["file_id", "input_path", "output_path", "score"] if c in df.columns]
    df_clean = df.drop(columns=drop_cols)

    # Soru bazlı özet istatistik
    summary_rows = []
    for col in df_clean.columns:
        if col == "Form_No":
            continue
        counts = df_clean[col].fillna("Boş").value_counts()
        for val, cnt in counts.items():
            summary_rows.append({
                "Alan / Soru": col,
                "Seçenek": val,
                "Adet": int(cnt),
                "Yüzde (%)": round((cnt / max(1, len(df_clean))) * 100, 1),
            })
    df_summary = pd.DataFrame(summary_rows)

    with pd.ExcelWriter(xlsx_path, engine="openpyxl") as writer:
        df_clean.to_excel(writer, sheet_name="Ham Veriler (Anonim)", index=False)
        df_summary.to_excel(writer, sheet_name="Özet İstatistik", index=False)
    print(f"Excel oluşturuldu: {xlsx_path}")


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Kullanım: python anket_excel.py outputs/Results/Results.csv [cikti.xlsx]")
        sys.exit(1)
    out = sys.argv[2] if len(sys.argv) > 2 else "anket_sonuclari.xlsx"
    convert_omr_csv_to_excel(sys.argv[1], out)
