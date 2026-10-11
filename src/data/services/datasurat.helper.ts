export function isAllowedAccess(action: string, profile: any, currentSurat: any, role: string, nextLevel?: number) {
  let newLevel = currentSurat.level;

  if (action === 'verifikasi_kadus') {
    const isOwnerKadus = profile.isKadus && profile.kadusDusunIds?.some((id: any) => String(id) === String(currentSurat.dusun));
    if ((role === 'operator' || isOwnerKadus) && Number(currentSurat.level) === 0) { console.log('positif cond ' + currentSurat.level); newLevel = 1; }
    else { console.log('negatif cond ' + currentSurat.level); return { success: false, error: 'Forbidden: hanya kadus wilayah ini yang bisa melakukan verifikasi' }; }
  } else if (action === 'proses') {
    if (role === 'operator' && currentSurat.level === 1) newLevel = 2;
    else return { success: false, error: 'Forbidden: hanya operator yang bisa memproses dokumen' };
  } else if (action === 'batal') {
    const userNik = profile?.nik || profile?.penduduk?.nik;
    if ((role === 'operator' || userNik === currentSurat.nik) && currentSurat.level !== 6) newLevel = 3;
    else return { success: false, error: 'Forbidden: hanya pemilik surat yang bisa membatalkan dokumen' };
  } else if (action === 'setujui') {
    if ((role === 'operator' || role === 'kepala-desa') && currentSurat.level === 2) newLevel = 4;
    else return { success: false, error: 'Forbidden: hanya kepala desa yang bisa menyetujui dokumen' };
  } else if (action === 'upload') {
    if ((role === 'operator') && currentSurat.level === 4) newLevel = 5;
    else return { success: false, error: 'Forbidden: hanya operator yang bisa upload dokumen' };
  } else if (action === 'selesai') {
    if (role === 'operator' && currentSurat.level === 5) newLevel = 6;
    else return { success: false, error: 'Forbidden: hanya operator yang bisa menyelesaikan dokumen' };
  } else if (action === 'komentar') {
    if (role !== 'operator') return { success: false, error: 'Forbidden: hanya operator yang bisa menambahkan komentar' };
  } else if (nextLevel !== undefined && role === 'operator') {
    newLevel = nextLevel;
  } else {
    return { success: false, error: 'Invalid action or permission' };
  }

  return { success: true, newLevel };
}
