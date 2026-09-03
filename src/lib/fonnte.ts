// src/lib/fonnte.ts

interface FonnteSendPayload {
  target: string; // Bisa nomor perorangan (0812xxx) atau ID Grup (xxx@g.us)
  message: string;
}

export async function kirimPesanFonnte({ target, message }: { target: string; message: string }) {
  const token = process.env.FONNTE_TOKEN?.trim();

  if (!token) {
    console.warn('⚠️ FONNTE_TOKEN belum diatur di .env.local');
    return { success: false, message: 'Fonnte token missing' };
  }

  try {
    const formData = new FormData();
    formData.append('target', target);
    formData.append('message', message);
    formData.append('countryCode', '62');

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: token,
      },
      body: formData,
      cache: 'no-store',
    });

    const data = await res.json();

    if (!data.status) {
      console.error('Gagal mengirim pesan Fonnte:', data);
      return { success: false, error: data };
    }

    return { success: true, data };
  } catch (error) {
    console.error('Error koneksi ke API Fonnte:', error);
    return { success: false, error };
  }
}