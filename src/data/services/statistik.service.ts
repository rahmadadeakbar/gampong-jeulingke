import { PendudukRepository } from "../repository/penduduk.repository";
import { DataSuratRepository } from "../repository/datasurat.repository";
import { StatistikRepository } from "../repository/statistik.repository";
import { hitungUmur } from "@/libs/dictionary";

export class StatistikService {
  static async getStatistikDesa() {
    try {
      const allPenduduk = await PendudukRepository.getAllPenduduk();
      const allSurat = await DataSuratRepository.getAllDataSurat();

      let laki = 0;
      let perempuan = 0;
      let totalWarga = 0;
      const dusunMap: Record<string, number> = {};
      const dusunGenderMap: Record<string, { laki: number, perempuan: number }> = {};

      allPenduduk.forEach((item: any) => {
        if (item.is_warga == 1) {
          totalWarga++;
          if (item.gender == 1) laki++;
          if (item.gender == 2) perempuan++;
          
          const dName = item.dusun_detail?.nama || 'Belum Ditentukan';
          dusunMap[dName] = (dusunMap[dName] || 0) + 1;
          
          if (!dusunGenderMap[dName]) dusunGenderMap[dName] = { laki: 0, perempuan: 0 };
          if (item.gender == 1) dusunGenderMap[dName].laki++;
          if (item.gender == 2) dusunGenderMap[dName].perempuan++;
        }
      });

      const wargaByGender = [
        { name: 'Laki-laki', value: laki },
        { name: 'Perempuan', value: perempuan }
      ];

      const wargaByDusun = Object.keys(dusunMap).map(k => ({
        name: k,
        value: dusunMap[k]
      }));
      
      const pendudukPerDusun = Object.keys(dusunGenderMap).map(k => ({
        name: k,
        laki: dusunGenderMap[k].laki,
        perempuan: dusunGenderMap[k].perempuan
      }));

      const levelMap: Record<number, number> = {};
      allSurat.forEach((item: any) => {
        levelMap[item.level] = (levelMap[item.level] || 0) + 1;
      });

      const getStatusText = (level: number) => {
        switch (level) {
          case 0: return 'Draft';
          case 1: return 'Verifikasi Kadus';
          case 2: return 'Diproses';
          case 3: return 'Dibatalkan';
          case 4: return 'Disetujui Kades';
          case 5: return 'Dicetak/Final';
          case 6: return 'Diambil/Selesai';
          default: return 'Lainnya';
        }
      };

      const suratByLevel = Object.keys(levelMap).map(k => ({
        name: getStatusText(Number(k)),
        value: levelMap[Number(k)]
      }));

      return {
        wargaByGender,
        wargaByDusun,
        pendudukPerDusun,
        totalWarga,
        suratByLevel,
        totalSurat: allSurat.length
      };
    } catch (error: any) {
      console.error("[StatistikService] Error:", error);
      throw new Error(error.message || "Gagal mengambil statistik");
    }
  }

  static async getStatistikFrontpage() {
    try {
      const {
        rpcData,
        suratDiprosesCount,
        asetData,
        disabilitasCount,
        disabilitasByDusun,
        miskinCount,
        miskinByDusun,
        wargaDemoRows
      } = await StatistikRepository.getFrontpageStats();

      const {
        totalPenduduk,
        totalWarga,
        totalWargaPindah,
        totalLaki,
        totalPerempuan,
        totalDisabilitas,
        totalKK,
        byDusun,
        byAgama,
        byUmur,
        byStatusKawin,
        byPendidikan,
        byPekerjaan,
        totalAktaLahir,
        totalAktaKawin,
        byGdr,
        byShdk
      } = rpcData || {};

      // Hitung ulang Umur, Status Kawin, dan Pendidikan secara akurat dari wargaDemoRows
      let accurateByUmur: Record<string, number> = byUmur || {};
      let accurateByStatusKawin: Record<string, number> = byStatusKawin || {};
      let accurateByPendidikan: Record<string, number> = byPendidikan || {};

      if (wargaDemoRows && wargaDemoRows.length > 0) {
        accurateByUmur = {};
        accurateByStatusKawin = {};
        accurateByPendidikan = {};

        wargaDemoRows.forEach((row) => {
          // 1. Umur (mendukung Excel serial date maupun YYYY-MM-DD / DD-MM-YYYY)
          const age = hitungUmur(row.tgl_lhr);
          if (age !== null && age >= 0 && age <= 120) {
            const ageKey = String(age);
            accurateByUmur[ageKey] = (accurateByUmur[ageKey] || 0) + 1;
          }

          // 2. Status Kawin (jangan paksa NULL menjadi 0 / Belum Kawin)
          const statusKey =
            row.status !== null && row.status !== undefined && String(row.status).trim() !== ''
              ? String(row.status)
              : 'Belum Diisi';
          accurateByStatusKawin[statusKey] = (accurateByStatusKawin[statusKey] || 0) + 1;

          // 3. Pendidikan (jangan paksa NULL menjadi 0 / Tidak Bersekolah)
          const pddkKey =
            row.pddk_akhir !== null && row.pddk_akhir !== undefined && String(row.pddk_akhir).trim() !== ''
              ? String(row.pddk_akhir)
              : 'Belum Diisi';
          accurateByPendidikan[pddkKey] = (accurateByPendidikan[pddkKey] || 0) + 1;
        });
      }

      const asetStats = {
        'Sangat Baik': 0, // 90-100
        'Baik': 0,        // 70-89
        'Rusak Ringan': 0, // 50-69
        'Rusak Berat': 0  // <50
      };

      let totalAset = 0;
      let asetAktif = 0;
      let asetBaik = 0;
      const asetByKategori: Record<string, number> = {};

      asetData?.forEach((aset: any) => {
        totalAset++;
        if (aset.is_active) asetAktif++;
        if (aset.quality >= 90) asetBaik++;

        const cat = aset.jlke_assets_categories?.kategori || 'Lainnya';
        asetByKategori[cat] = (asetByKategori[cat] || 0) + 1;

        if (aset.is_active) {
          const q = aset.quality || 0;
          if (q >= 90) asetStats['Sangat Baik']++;
          else if (q >= 70) asetStats['Baik']++;
          else if (q >= 50) asetStats['Rusak Ringan']++;
          else asetStats['Rusak Berat']++;
        }
      });

      return {
        totalWarga,
        totalPenduduk,
        totalWargaPindah,
        totalKK,
        totalLaki,
        totalPerempuan,
        totalDisabilitas: disabilitasCount ?? totalDisabilitas ?? 0,
        disabilitasByDusun: disabilitasByDusun || {},
        totalMiskin: miskinCount ?? 0,
        miskinByDusun: miskinByDusun || {},
        totalSuratDiproses: suratDiprosesCount || 0,
        byDusun,
        byAgama,
        byUmur: accurateByUmur,
        byStatusKawin: accurateByStatusKawin,
        byPendidikan: accurateByPendidikan,
        byPekerjaan,
        byGdr,
        byShdk,
        totalAktaLahir,
        totalAktaKawin,
        asetStats,
        asetSummary: {
          total: totalAset,
          aktif: asetAktif,
          kondisiBaik: asetBaik,
          byKategori: asetByKategori
        }
      };
    } catch (error: any) {
      console.error("[StatistikService Frontpage] Error:", error);
      throw new Error(error.message || "Gagal mengambil statistik frontpage");
    }
  }
}
