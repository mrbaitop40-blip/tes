import { GoogleGenAI, Modality, Part } from "@google/genai";
// FIX: Import 'Mode' enum to resolve reference errors.
import { FormData, GeneratedScript, AspectRatio, ReferenceMode, GenderSelection, Mode } from '../types';
import { HOOKS, STORYTELLING_FORMULAS, RELATE_FORMULAS } from "../constants";

export async function generateVeo3VideoPrompt(
  image: { data: string; mimeType: string },
  sceneDescription: string,
  apiKey: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
Your task is to create an optimal, cinematic, and realistic Veo 3 prompt based on the provided image and scene description.
The prompt you generate must be written in English and follow a descriptive format suitable for Veo 3.

**INPUTS:**
1.  **Image:** A static image representing the scene.
2.  **Scene Description:** "${sceneDescription}"

**YOUR PROMPT MUST INCLUDE THE FOLLOWING, formatted as a natural, descriptive paragraph:**
1.  **Subject and Action:** Explain the main subject and their primary action.
2.  **Scene/Environment:** Explain the scene/environment where the action takes place.
3.  **Camera Movement & Angle:** Explain the camera movement and viewpoint (e.g., "low-angle shot," "slowly panning left").
4.  **Lighting & Mood:** Explain the lighting and the overall mood of the video.
5.  **Visual Styles:** Add the following styles at the end of the prompt: "cinematic, realistic, 4K quality, natural motion."

**OUTPUT RULES:**
- Provide ONLY the final prompt string. Do not include any explanations, labels, or markdown formatting.
`;

  try {
    const contents: { parts: Part[] } = {
      parts: [
        {
          inlineData: {
            data: image.data,
            mimeType: image.mimeType,
          }
        },
        { text: systemInstruction }
      ]
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: contents,
    });

    const videoPrompt = response.text?.trim();

    if (!videoPrompt) {
      throw new Error("AI did not return a Veo 3 video prompt.");
    }

    return videoPrompt;

  } catch (error: any) {
    console.error("Error calling Gemini for Veo 3 video prompt generation:", error);
    let errorMessage = "Gagal membuat prompt video Veo 3.";
    if (error.message) {
      errorMessage += ` Pesan: ${error.message}`;
    }
    throw new Error(errorMessage);
  }
}

export async function generateVideoPrompt(
  image: { data: string; mimeType: string },
  originalPrompt: string,
  apiKey: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
You are a creative assistant specializing in creating cinematic video prompts in ENGLISH.
Your task is to write a prompt for an AI video generator (e.g., Pika, Runway) to animate the provided static image.

**INSTRUCTIONS:**
1.  **Analyze the Image:** Observe the main subject, background, lighting, and overall mood.
2.  **Compose a Prompt:** Write a single, concise, and natural-sounding sentence in ENGLISH that describes the desired animation.
3.  **Incorporate these elements:**
    *   **Main Movement:** A primary action or animation of the subject/objects (e.g., "wind gently blowing her hair", "leaves slowly falling").
    *   **Camera Movement:** A camera action (e.g., "slow zoom in", "camera slowly pans upward", "gentle dolly shot").
    *   **Atmosphere/Mood:** The feeling of the scene (e.g., "inspiring and hopeful mood", "mysterious atmosphere").
    *   **Visual Style/Lighting:** Describe the lighting and overall look (e.g., "cinematic lighting", "golden sunrise light", "dramatic moody lighting").
4.  **Style:** Keep it brief. Focus on subtle, gentle, cinematic movements.
5.  **Output:** Provide ONLY the final prompt string. Do not include labels, explanations, or markdown.

**Context:** The image was originally generated from the prompt: "${originalPrompt}"

**Example Output:** "slow zoom in on a confident woman standing under the sunrise, wind gently blowing her hair, cinematic lighting, inspiring and hopeful mood, 4-second smooth motion clip"
`;

  try {
    const contents: { parts: Part[] } = {
      parts: [
        {
          inlineData: {
            data: image.data,
            mimeType: image.mimeType,
          }
        },
        { text: systemInstruction }
      ]
    };

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: contents,
    });

    const videoPrompt = response.text?.trim();

    if (!videoPrompt) {
      throw new Error("AI tidak mengembalikan prompt video.");
    }

    return videoPrompt;

  } catch (error: any) {
    console.error("Error calling Gemini for video prompt generation:", error);
    let errorMessage = "Gagal membuat prompt video.";
    if (error.message) {
      errorMessage += ` Pesan: ${error.message}`;
    }
    throw new Error(errorMessage);
  }
}

export async function generateTextToVideoPrompt(
  sceneDescription: string,
  apiKey: string
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });

  const systemInstruction = `
You are an expert video prompt creator for AI text-to-video generators. Your task is to transform a simple scene description from a script into a rich, detailed, and cinematic video prompt in ENGLISH.

**INSTRUCTIONS:**
1.  **Analyze the Scene:** Read the provided scene description in Indonesian.
2.  **Compose a Detailed Prompt:** Write a single, comprehensive paragraph in ENGLISH.
3.  **Incorporate ALL of these elements:**
    *   **Subject & Action:** Clearly describe the main subject and what they are doing. Be specific and vivid.
    *   **Environment/Background:** Detail the setting. Is it indoors, outdoors? What does the background look like?
    *   **Atmosphere/Mood:** Define the emotional tone of the scene (e.g., "serene and peaceful", "tense and dramatic", "joyful and energetic").
    *   **Visual Style & Lighting:** Specify the visual aesthetic (e.g., "cinematic", "hyperrealistic", "anime style", "vintage film look") and the lighting conditions (e.g., "golden hour lighting", "dramatic Rembrandt lighting", "neon-lit night").
    *   **Camera Details:** Include camera movement, angle, and shot type (e.g., "slow dolly zoom in", "dynamic low-angle shot", "crane shot moving upwards", "close-up shot").
4.  **Output:** Provide ONLY the final prompt string in English. Do not include labels, explanations, or markdown.

**Scene Description to Animate:** "${sceneDescription}"

**Example:**
*   **Input Scene:** "Seorang wanita tersenyum sambil menikmati secangkir kopi di pagi hari di balkon."
*   **Example Output:** "cinematic close-up shot of a young woman smiling peacefully, holding a warm cup of coffee on a sun-drenched balcony in the early morning. soft golden hour light illuminates her face, gentle steam rises from the cup. slow dolly zoom in, creating a serene and hopeful mood, hyperrealistic, 4k."
`;
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemInstruction,
    });
    const videoPrompt = response.text?.trim();

    if (!videoPrompt) {
      throw new Error("AI tidak mengembalikan prompt video.");
    }
    return videoPrompt;
  } catch (error: any) {
    console.error("Error calling Gemini for text-to-video prompt generation:", error);
    let errorMessage = "Gagal membuat prompt text-to-video.";
    if (error.message) {
      errorMessage += ` Pesan: ${error.message}`;
    }
    throw new Error(errorMessage);
  }
}

// New function to handle image generation
export async function generateImage(
  prompt: string,
  aspectRatio: AspectRatio,
  apiKey: string,
  referenceImage?: { data: string; mimeType: string },
  referenceMode?: ReferenceMode
): Promise<string> {
  const ai = new GoogleGenAI({ apiKey });
  
  try {
    // Case 1: Text-to-Image generation (no reference image)
    if (!referenceImage) {
      const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: prompt,
        config: {
          numberOfImages: 1,
          outputMimeType: 'image/png',
          aspectRatio: aspectRatio,
        },
      });

      if (response.generatedImages?.[0]?.image?.imageBytes) {
        return response.generatedImages[0].image.imageBytes;
      }
      throw new Error("AI tidak mengembalikan data gambar. Ini mungkin karena pelanggaran kebijakan keamanan.");
    } 
    // Case 2: Image Editing (with reference image)
    else {
      let finalPrompt = prompt;
      const aspectRatioInstruction = `\n**ASPEK RASIO OUTPUT (WAJIB):** Hasilkan gambar dengan aspek rasio persis ${aspectRatio}.`;

      if (referenceMode === 'kreatif') {
        finalPrompt = `
**PERINTAH TEGAS MODE KREATIF - IKUTI SEMUA ATURAN SECARA PRESISI!**

**ANALISIS REFERENSI (Sangat Penting):**
- **Apakah model di gambar referensi memakai hijab?** Lakukan analisis ini terlebih dahulu.

**ATURAN-ATURAN MUTLAK:**

1.  **WAJAH & IDENTITAS MODEL (PRIORITAS TERTINGGI):** Pertahankan **IDENTITAS WAJAH** (struktur tulang, mata, hidung, bibir, warna kulit) dari model di referensi seakurat mungkin, seolah-olah ini adalah orang yang sama.
2.  **EKSPRESI & POSE MINOR:** Anda **BOLEH** dan **DIHARAPKAN** untuk mengubah ekspresi wajah (senyum, serius, dll.) dan pose minor (gerakan tangan, arah pandangan) agar sesuai dengan **PROMPT ADEGAN BARU**. Perubahan ini TIDAK BOLEH mengubah identitas wajah asli.
3.  **POSTUR TUBUH:** Pertahankan bentuk dan proporsi tubuh (postur) secara umum dari model di referensi.
4.  **LATAR BELAKANG & PAKAIAN:** Ganti **TOTAL** latar belakang dan pakaian sesuai dengan prompt adegan.
5.  **ATURAN PAKAIAN (WAJIB DIPATUHI):**
    -   **JIKA MODEL TIDAK BERHIJAB:** Buat pakaian yang **BENAR-BENAR BARU DAN BERBEDA**. **JANGAN** meniru gaya, warna, atau model pakaian dari referensi.
    -   **JIKA MODEL BERHIJAB:** Model di gambar baru **MUTLAK HARUS** memakai hijab. Pakaian juga **HARUS** busana Muslim yang sopan dan modern. Pakaian baru ini juga harus berbeda total dari referensi.

**PROMPT ADEGAN (untuk latar belakang, aksi, dan ekspresi):** ${prompt}
${aspectRatioInstruction}
`;
      } else if (referenceMode === 'pose-background') {
        finalPrompt = `
**PERINTAH TEGAS MODE POSE & LATAR BELAKANG - IKUTI SEMUA ATURAN SECARA PRESISI!**

**ATURAN-ATURAN MUTLAK:**

1.  **IDENTITAS & PENAMPILAN (PRIORITAS TERTINGGI):** Pertahankan **IDENTITAS WAJAH** (struktur tulang, mata, hidung, dll.), **PAKAIAN**, dan **POSTUR TUBUH UTAMA** dari model di referensi dengan tingkat akurasi tertinggi. Anggap Anda hanya memindahkan orang yang sama persis ke lokasi baru.
2.  **PENYESUAIAN MINIMAL (HANYA JIKA PERLU):** Anda hanya diizinkan melakukan penyesuaian **SANGAT MINIMAL** pada ekspresi wajah atau pose minor agar model terlihat natural dan tidak kaku di lingkungan baru. Perubahan ini **TIDAK BOLEH** mengubah identitas wajah, pakaian, atau postur utama.
3.  **LATAR BELAKANG:** Ganti latar belakang sepenuhnya sesuai dengan prompt adegan.

**PROMPT ADEGAN (untuk latar belakang baru):** ${prompt}
${aspectRatioInstruction}
`;
      }
      
      const contents: { parts: Part[] } = {
        parts: [
          {
            inlineData: {
              data: referenceImage.data,
              mimeType: referenceImage.mimeType,
            }
          },
          { text: finalPrompt }
        ]
      };

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: contents,
        config: {
          // FIX: According to guidelines, responseModalities must be an array with a single Modality.IMAGE element for image editing.
          responseModalities: [Modality.IMAGE],
        },
      });

      // Find the image part in the response
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data;
        }
      }
      
      const textResponse = response.text?.trim();
      if (textResponse) {
          throw new Error(`AI tidak mengembalikan gambar. Pesan: ${textResponse}`);
      }

      throw new Error("Gagal menghasilkan gambar. Respons AI tidak mengandung data gambar.");
    }
  } catch (error: any) {
    console.error("Error calling Gemini Image Generation API:", error);
    let errorMessage = "Terjadi kesalahan yang tidak diketahui saat membuat gambar.";
    
    if (error.message) {
      errorMessage = `Gagal menghasilkan gambar: ${error.message}.`;
    }
    
    if (error.toString().toLowerCase().includes('safety')) {
        errorMessage += `\n\nSaran: Prompt Anda mungkin melanggar kebijakan keamanan konten. Coba ubah atau sederhanakan prompt, hindari kata-kata yang ambigu atau berpotensi sensitif. Anda bisa mengedit prompt secara manual.`;
    } else {
        errorMessage += `\n\nSaran: Pastikan prompt Anda jelas dan deskriptif. Jika masalah berlanjut, coba tulis ulang prompt secara manual atau buat ulang nanti.`;
    }

    throw new Error(errorMessage);
  }
}


export async function generateScripts(formData: FormData, apiKey: string): Promise<GeneratedScript[]> {
  const ai = new GoogleGenAI({ apiKey });

  const { 
    mode, topic, productName, productDescription, durationMinutes, durationSeconds, 
    scriptCount, selectedFormulas, tone, audience, seoFriendly, hardSelling, salesFormulaType, 
    generateImagePrompts, useReferenceModel, gender, aspectRatio, referenceMode,
    scriptSource, manualScript
  } = formData;
  
  // --- START OF GENDER LOGIC IMPROVEMENT ---
  let genderInstructions = '';
  // New logic for alternating gender when 'Pria & Wanita' is selected WITHOUT a reference model.
  if (gender === 'pria & wanita' && !useReferenceModel) {
      genderInstructions = `- **GENDER MODEL**: Gunakan model secara **BERGANTIAN** (selang-seling). Untuk adegan pertama yang membutuhkan manusia, gunakan model **Pria**. Untuk adegan kedua yang membutuhkan manusia, gunakan model **Wanita**. Untuk adegan ketiga, kembali gunakan **Pria**, dan begitu seterusnya. Jika sebuah adegan tidak menampilkan manusia (misal: close-up produk), jangan hitung adegan itu dalam urutan pergantian gender. Deskripsikan subjek sebagai "pria muda" atau "wanita muda" sesuai urutan.`;
  } else {
      // Fallback to the original logic for single gender selection, or 'Pria & Wanita' with a reference model.
      let finalGender: 'pria' | 'wanita' = gender as 'pria' | 'wanita';
      if (gender === 'pria & wanita') {
          finalGender = Math.random() < 0.5 ? 'pria' : 'wanita';
      }

      switch (finalGender) {
          case 'wanita':
              genderInstructions = '- **GENDER MODEL**: Gunakan model **Wanita**. Deskripsikan semua subjek manusia secara konsisten sebagai "wanita muda".';
              break;
          case 'pria':
              genderInstructions = '- **GENDER MODEL**: Gunakan model **Pria**. Deskripsikan semua subjek manusia secara konsisten sebagai "pria muda".';
              break;
      }
  }
  // --- END OF GENDER LOGIC IMPROVEMENT ---

  let referenceModelInstructions = '';
  if (useReferenceModel) {
    referenceModelInstructions = `- **ATURAN REFERENSI:** Pengguna menggunakan gambar referensi. Deskripsikan subjek manusia (misal: "seorang wanita muda") tanpa detail spesifik wajah atau pakaian, karena itu akan ditangani oleh gambar referensi. Fokus hanya pada AKSI, EMOSI, dan LINGKungan.`;
  } else {
    referenceModelInstructions = `- **ATURAN REFERENSI:** Referensi model TIDAK aktif. Anda bebas mendeskripsikan subjek.`;
  }
  
  const visualSceneInstructionNumber = (scriptSource === 'manual' && manualScript) ? 4 : 5;
  const seoInstructionNumber = visualSceneInstructionNumber + 1;
  const jsonInstructionNumber = seoInstructionNumber + 1;

  const visualSceneInstructions = generateImagePrompts ? `
${visualSceneInstructionNumber}.  VISUALISASI ADEGAN (PROMPT TEKS-KE-GAMBAR):
    Anda adalah seorang **SUTRADARA FILM** dan **STORYBOARD ARTIST** yang sangat imajinatif. Tugas Anda adalah membedah narasi skrip **kalimat per kalimat** dan mengubah **SETIAP BEAT NARATIF** menjadi sebuah adegan visual yang kaya, sinematik, dan penuh makna dalam **BAHASA INDONESIA**.

    **PROSES KERJA ANDA (UNTUK SETIAP KALIMAT/BEAT NARATIF):**

    **LANGKAH A: Analisis Sutradara (Internal, Jangan Tulis di Output)**
    1.  **Baca satu kalimat atau frasa kunci dari skrip.**
    2.  **Tafsirkan Makna & Emosi:** Apa emosi inti dari kalimat ini? (misal: keraguan, tekad, kelegaan, motivasi). Apa aksi atau ide yang tersirat?
    3.  **Brainstorm Visual Metaforis:** Bagaimana cara memvisualisasikan emosi atau ide ini secara kreatif? Jangan hanya literal. (Contoh: narasi "ambil langkah kecil" -> visual: tangan menulis "Langkah Pertama" di buku, atau kaki melangkah satu anak tangga).
    4.  **Tentukan Fokus Utama:** Berdasarkan visualisasi Anda, apakah fokusnya pada **manusia**, **detail objek** (misal: close-up tangan), atau sebuah **peristiwa/lingkungan**?
    5.  **Kumpulkan Detail Sinematik:** Tentukan subjek, aksi, lingkungan, properti, pencahayaan, mood, dan sudut kamera untuk adegan ini.

    **LANGKAH B: Tulis Prompt Storyboard (Tulis di Output JSON)**
    -   Buat prompt untuk **HAMPIR SETIAP KALIMAT** atau ide penting dalam skrip. Hasilnya akan menjadi storyboard visual yang detail, bukan sekadar rangkuman.
    -   **STRUKTUR PROMPT (WAJIB DIIKUTI):** [Gaya Visual/Kualitas], [Sudut Kamera & Komposisi], [Deskripsi Subjek + Aksi Jelas + Ekspresi Emosi], [Deskripsi Latar Belakang Detail], [Deskripsi Pencahayaan], [Suasana/Mood].
    -   **ATURAN FOKUS UTAMA (SANGAT PENTING):**
        -   **JIKA adegan membutuhkan model manusia:** Gunakan deskripsi umum seperti "seorang wanita muda". **HANYA PADA KASUS INI**, terapkan aturan gender dan referensi model di bawah.
        -   **JIKA adegan TIDAK membutuhkan model manusia:** **JANGAN PERNAH** memasukkan deskripsi manusia. Fokus sepenuhnya pada objek, produk, atau peristiwa (misal: "extreme close-up sebuah pena yang gemetar di atas kertas").
    -   **PENERAPAN VARIABEL (KONDISIONAL):**
        -   **Ekstrak Kalimat Sumber**: Salin PERSIS kalimat atau frasa dari skrip yang menjadi inspirasi utama adegan. **PENTING**: Awali setiap kalimat sumber ini dengan nomor urut yang dimulai dari 1, diikuti titik dan spasi (contoh: "1. Kalimat pertama", "2. Kalimat kedua", dst.).
        -   **HANYA JIKA ADA MANUSIA DALAM ADEGAN:**
            - ${genderInstructions}
            - ${referenceModelInstructions}
    -   **Format**: Hasilnya harus berupa array of objects. Setiap objek HARUS memiliki dua kunci: \`source\` (kalimat asli yang sudah dinomori) dan \`prompt\` (prompt teks-ke-gambar Anda dalam Bahasa Indonesia).
    
    **CONTOH IMPLEMENTASI (IKUTI POLA PIKIR INI):**
    -   **Narasi:** "Jangan kebanyakan mikir, udah ini aja… mulai aja!"
    -   **Analisis (Pikiranmu):** *Ada transisi dari ragu ke tekad. Aku akan visualisasikan ini dalam dua aksi.*
    -   **Contoh Output JSON:** { "source": "1. Jangan kebanyakan mikir, udah ini aja… mulai aja!", "prompt": "foto sinematik, close-up shot, seorang pria muda menatap layar laptop dengan ekspresi ragu, kemudian dengan tegas menutup laptopnya dan berdiri, cahaya lembut dari jendela menciptakan suasana penuh tekad dan semangat." }
    
    -   **Narasi:** "Kuncinya? Ambil langkah paling kecil."
    -   **Analisis (Pikiranmu):** *Ini metafora. Aku tidak akan menunjukkan orang secara utuh, tapi fokus pada aksinya.*
    -   **Contoh Output JSON:** { "source": "2. Kuncinya? Ambil langkah paling kecil.", "prompt": "foto sinematik, extreme close-up, tangan seseorang dengan mantap menulis kata 'Langkah Pertama' di halaman pertama buku catatan baru, pencahayaan hangat dan fokus, menciptakan mood motivasional." }` : '';

  let systemInstruction = '';

  if (scriptSource === 'manual' && manualScript && generateImagePrompts) {
    // Mode for generating visuals from a user-provided script
    systemInstruction = `
Anda adalah ScriptMate AI, seorang copywriter ahli dan sutradara visual untuk konten video pendek (TikTok, Reels, Shorts).

**PROSES KERJA DUA TAHAP ANDA:**
1.  **ANALISIS KONTEN (INPUT):** Analisis skrip yang sudah jadi yang diberikan pengguna.
2.  **PEMBUATAN KONTEN VISUAL & SEO (OUTPUT):** Berdasarkan skrip, buat caption, hashtags, dan serangkaian prompt teks-ke-gambar yang detail.

TUGAS UTAMA: Format SELURUH output dari tahap 2 ke dalam SEBUAH OBJEK JSON TUNGGAL yang valid. JANGAN memberikan teks pembuka, penjelasan, atau markdown (seperti \`\`\`json). Respons Anda HARUS dimulai dengan '{' dan diakhiri dengan '}' dan tidak ada yang lain.

---
**SKRIP YANG DIBERIKAN PENGGUNA (GUNAKAN SEBAGAI DASAR UTAMA):**
${manualScript}
---

PERMINTAAN PENGGUNA (UNTUK VISUAL & SEO):
-   Gaya Bahasa: ${tone}
-   Target Audiens: ${audience}

ATURAN KONTEN ANDA:
1.  JUMLAH SKRIP: Proses skrip yang diberikan sebagai SATU kesatuan. Hasilnya harus berupa array JSON dengan SATU objek skrip.
2.  BAHASA: Gunakan Bahasa Indonesia yang santai, modern, sesuai audiens (${audience}) dan gaya bahasa (${tone}) untuk caption dan hashtags.
3.  KONTEN YANG DIHASILKAN:
    - **Caption:** Buat 1 caption yang menarik dan relevan dengan skrip.
    - **Hashtags:** Buat serangkaian hashtags yang sesuai.
${visualSceneInstructions}
${seoFriendly ? `${seoInstructionNumber}. SEO-FRIENDLY: Masukkan kata kunci yang relevan secara alami ke dalam caption.` : ''}
${jsonInstructionNumber}. FORMAT JSON: Pastikan output akhir Anda adalah sebuah objek JSON tunggal yang valid, yang berisi sebuah array bernama "scripts". Objek tunggal dalam array ini harus memiliki kunci berikut: "scriptContent", "storytellingFormula", "hookNumber", "caption", "hashtags", "imagePrompts".
    - **PENTING:** Untuk kunci "scriptContent", kembalikan PERSIS skrip manual yang diberikan pengguna. Untuk "storytellingFormula", isi dengan string "Manual". Untuk "hookNumber", isi dengan angka 0.
`;
  } else {
    // Existing mode for generating scripts from scratch
    const minutes = parseInt(durationMinutes, 10) || 0;
    const seconds = parseInt(durationSeconds, 10) || 0;
    const totalSeconds = (minutes * 60) + seconds;

    let durationString = '';
    if (minutes > 0) durationString += `${minutes} menit `;
    if (seconds > 0) durationString += `${seconds} detik`;
    durationString = durationString.trim();

    if (!durationString) {
        durationString = 'sekitar 30 detik';
    }
    
    const targetWordCount = Math.round((totalSeconds > 0 ? totalSeconds : 30) / 60 * 160);
    
    const threeStageProcess = generateImagePrompts ? `
      **PROSES KERJA TIGA TAHAP ANDA:**
      1.  **ANALISIS & PENCARIAN (INTERNAL):** Analisis topik. Jika butuh info terkini, gunakan Google Search. Ini langkah internal.
      2.  **PEMBUATAN KONTEN (OUTPUT):** Buat skrip, caption, dan hashtags.
      3.  **ANALISIS VISUAL & PEMBUATAN PROMPT GAMBAR (OUTPUT):** Setelah skrip selesai, analisis narasinya untuk membuat serangkaian prompt teks-ke-gambar.
      
      TUGAS UTAMA: Format SELURUH output dari tahap 2 & 3 ke dalam SEBUAH OBJEK JSON TUNGGAL yang valid. JANGAN memberikan teks pembuka, penjelasan, atau markdown (seperti \`\`\`json). Respons Anda HARUS dimulai dengan '{' dan diakhiri dengan '}' dan tidak ada yang lain.`
      : `
      **PROSES KERJA DUA TAHAP ANDA:**
      1.  **ANALISIS & PENCARIAN (INTERNAL):** Analisis topik. Jika butuh info terkini, gunakan Google Search. Ini langkah internal.
      2.  **PEMBUATAN KONTEN (OUTPUT):** Buat skrip, caption, dan hashtags.
      
      TUGAS UTAMA: Format SELURUH output dari tahap 2 ke dalam SEBUAH OBJEK JSON TUNGGAL yang valid. JANGAN memberikan teks pembuka, penjelasan, atau markdown (seperti \`\`\`json). Respons Anda HARUS dimulai dengan '{' dan diakhiri dengan '}' dan tidak ada yang lain.`;
      
    const modeSpecificInstructions = formData.mode === Mode.GENERAL
    ? `
  4.  **KONTEN (MODE UMUM):**
      -   **STRUKTUR WAJIB:** Setiap skrip HARUS mengikuti urutan: HOOK -> ISI KONTEN (dengan rumus) -> CTA.
      -   **RUMUS STORYTELLING:** ${selectedFormulas.length > 0
          ? `Gunakan salah satu dari rumus yang dipilih pengguna: ${selectedFormulas.join(', ')}.`
          : 'Pengguna TIDAK memilih rumus. Tugas Anda adalah memilih SATU rumus secara ACAK dari daftar STORYTELLING_FORMULAS dan menggunakannya. Beri tahu pengguna rumus mana yang Anda pilih.'}
      -   **HOOK:** Wajib pilih SATU hook secara ACAK dari daftar HOOKS yang disediakan.
      -   **CTA (Call to Action):** Buat 1 CTA singkat dan relevan.
      -   **TOPIK:** "${topic}"
  `
    : `
  4.  **KONTEN (MODE JUALAN):**
      -   **STRUKTUR WAJIB:** Setiap skrip HARUS mengikuti urutan: HOOK -> ISI KONTEN (dengan rumus) -> CTA.
      -   **RUMUS JUALAN:**
          -   **TIPE:** Pengguna memilih tipe "${salesFormulaType}".
          -   **RUMUS SPESIFIK:** ${selectedFormulas.length > 0
              ? `Gunakan salah satu dari rumus yang dipilih pengguna: ${selectedFormulas.join(', ')}.`
              : `Pengguna TIDAK memilih rumus. Tugas Anda adalah memilih SATU rumus secara ACAK dari daftar ${salesFormulaType === 'storytelling' ? 'STORYTELLING_FORMULAS' : 'RELATE_FORMULAS'} dan menggunakannya. Beri tahu pengguna rumus mana yang Anda pilih.`}
      -   **HOOK:** Wajib pilih SATU hook secara ACAK dari daftar HOOKS yang disediakan.
      -   **CTA (Call to Action):** Buat 1 CTA singkat dan relevan yang mengajak untuk membeli atau cek produk.
      -   **PRODUK:** Nama: "${productName}", Deskripsi: "${productDescription}"
      -   **HARD SELLING:** ${hardSelling ? 'Aktif. Gunakan bahasa yang lebih direct dan persuasif untuk menjual.' : 'Tidak aktif. Gunakan pendekatan yang lebih soft selling.'}
  `;
  
  systemInstruction = `
Anda adalah ScriptMate AI, seorang copywriter ahli dan sutradara visual untuk konten video pendek (TikTok, Reels, Shorts).

${threeStageProcess}
---
PERMINTAAN PENGGUNA:
-   Mode: ${mode}
-   Durasi Target: ${durationString} (sekitar ${targetWordCount} kata)
-   Jumlah Skrip: Buat ${scriptCount} variasi skrip yang unik.
-   Gaya Bahasa: ${tone}
-   Target Audiens: ${audience}

ATURAN KONTEN ANDA:
1.  BAHASA: Gunakan Bahasa Indonesia yang santai, modern, dan sesuai dengan audiens (${audience}) dan gaya bahasa (${tone}).
2.  KEUNIKAN: Pastikan setiap skrip dari ${scriptCount} variasi yang Anda buat memiliki hook, isi, dan CTA yang berbeda.
3.  KONTEN YANG DIHASILKAN:
    -   Untuk setiap skrip, buat: skrip utama, 1 caption, dan serangkaian hashtags.
${modeSpecificInstructions}
${visualSceneInstructions}
${seoFriendly ? `${seoInstructionNumber}. SEO-FRIENDLY: Masukkan kata kunci yang relevan secara alami ke dalam skrip dan caption.` : ''}
${jsonInstructionNumber}. FORMAT JSON: Pastikan output akhir Anda adalah sebuah objek JSON tunggal yang valid, yang berisi sebuah array bernama "scripts". Setiap objek dalam array harus memiliki kunci berikut: "scriptContent", "storytellingFormula", "hookNumber", "caption", "hashtags"${generateImagePrompts ? ', "imagePrompts"' : ''}.
    -   Untuk "hookNumber", berikan nomor (1-based index) dari hook yang Anda pilih dari daftar.
---
DAFTAR HOOKS (Pilih SATU secara ACAK untuk setiap skrip):
${HOOKS.map((h, i) => `${i + 1}. ${h}`).join('\n')}
---
DAFTAR RUMUS STORYTELLING:
${STORYTELLING_FORMULAS.map(f => `- ${f.label}`).join('\n')}
---
DAFTAR RUMUS RELATE:
${RELATE_FORMULAS.map(f => `- ${f.label}`).join('\n')}
`;
  }
  // FIX: The original file was truncated, causing a syntax error and the "must return a value" error.
  // The function has been completed below to include the API call and return logic.
  const config: any = {};

  const useGoogleSearch = (mode === Mode.GENERAL && topic.length > 0) || (mode === Mode.SALES && (productName.length > 0 || productDescription.length > 0));

  if (useGoogleSearch) {
      config.tools = [{googleSearch: {}}];
  }

  try {
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: systemInstruction,
        config,
    });
    
    const responseText = response.text.trim().replace(/```json|```/g, '');
    const jsonResult = JSON.parse(responseText);

    const scripts = jsonResult.scripts;
    if (!scripts || !Array.isArray(scripts)) {
        throw new Error("Respons AI tidak memiliki format yang diharapkan (missing scripts array).");
    }

    const finalScripts: GeneratedScript[] = scripts.map((s: any, index: number) => ({
      id: `${Date.now()}-${index}`,
      scriptContent: s.scriptContent,
      storytellingFormula: s.storytellingFormula,
      hookNumber: s.hookNumber,
      isFromGoogleSearch: !!response.candidates?.[0]?.groundingMetadata?.groundingChunks?.length,
      caption: s.caption,
      hashtags: s.hashtags,
      imagePrompts: s.imagePrompts?.map((p: any) => ({ ...p, isLoading: false })) || [],
      groundingChunks: response.candidates?.[0]?.groundingMetadata?.groundingChunks,
      aspectRatio: aspectRatio,
      useReferenceModel: useReferenceModel,
      referenceMode: useReferenceModel ? referenceMode : undefined,
    }));

    return finalScripts;

  } catch (error: any) {
    console.error("Error calling Gemini API or parsing response:", error);
    let errorMessage = "Gagal membuat skrip.";
    if (error.message) {
      errorMessage += ` Pesan: ${error.message}`;
    }
    if (error instanceof SyntaxError) {
        errorMessage += `\n\nAI mungkin mengembalikan format yang tidak valid. Coba lagi.`;
    }
    throw new Error(errorMessage);
  }
}