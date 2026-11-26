export function isAllowedAccess(action: string, profile: any, currentSurat: any, role: string, nextLevel?: number) {
  if (!currentSurat) return { success: false, error: 'Data surat tidak ditemukan' };

  let newLevel = currentSurat.level;
  const effectiveRole = role || profile?.role || '';

  const staffRoles = ['operator', 'administrator', 'petugas-layanan', 'kepala-desa', 'sekretaris-desa'];

  if (action === 'verifikasi_kadus') {
    const isOwnerKadus = Boolean(profile?.isKadus && profile?.kadusDusunIds?.some((id: any) => String(id) === String(currentSurat.dusun)));
    if ((staffRoles.includes(effectiveRole) || isOwnerKadus) && Number(currentSurat.level) === 0) {
      newLevel = 1;
    } else {
      return { success: false, error: 'Forbidden: hanya kadus wilayah ini atau staf yang bisa melakukan verifikasi' };
    }
  } else if (action === 'proses') {
    if (['operator', 'administrator', 'petugas-layanan', 'sekretaris-desa'].includes(effectiveRole) && (currentSurat.level === 0 || currentSurat.level === 1)) newLevel = 2;
    else return { success: false, error: 'Forbidden: hanya operator atau petugas layanan yang bisa memproses dokumen' };
  } else if (action === 'batal') {
    const userNik = profile?.nik || profile?.penduduk?.nik;
    if ((staffRoles.includes(effectiveRole) || (userNik && userNik === currentSurat.nik)) && currentSurat.level !== 6) newLevel = 3;
    else return { success: false, error: 'Forbidden: hanya pemilik surat atau pengelola yang bisa membatalkan dokumen' };
  } else if (action === 'setujui') {
    if (['operator', 'administrator', 'kepala-desa', 'sekretaris-desa'].includes(effectiveRole) && (currentSurat.level === 1 || currentSurat.level === 2)) newLevel = 4;
    else return { success: false, error: 'Forbidden: hanya kepala desa atau sekretaris desa yang bisa menyetujui dokumen' };
  } else if (action === 'upload') {
    if (['operator', 'administrator', 'petugas-layanan'].includes(effectiveRole) && currentSurat.level === 4) newLevel = 5;
    else return { success: false, error: 'Forbidden: hanya operator atau petugas layanan yang bisa upload dokumen' };
  } else if (action === 'selesai') {
    if (['operator', 'administrator', 'petugas-layanan'].includes(effectiveRole) && (currentSurat.level === 4 || currentSurat.level === 5)) newLevel = 6;
    else return { success: false, error: 'Forbidden: hanya operator atau petugas layanan yang bisa menyelesaikan dokumen' };
  } else if (action === 'komentar') {
    if (!staffRoles.includes(effectiveRole)) return { success: false, error: 'Forbidden: hanya staf yang bisa menambahkan komentar' };
  } else if (nextLevel !== undefined && staffRoles.includes(effectiveRole)) {
    newLevel = nextLevel;
  } else {
    return { success: false, error: 'Invalid action or permission' };
  }

  return { success: true, newLevel };
}
