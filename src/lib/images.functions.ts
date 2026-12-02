import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const SIZES = { potret: "1024x1536", persegi: "1024x1024", lanskap: "1536x1024" } as const;

const REALISM =
  "Candid unedited smartphone photo, shot on an ordinary phone camera (main lens, f/1.8), natural available light only, true-to-life skin texture with visible pores, fine hairs and small imperfections, natural color, slight sensor noise, realistic depth of field, no retouching, no beauty filter, no CGI, no illustration, no airbrushed or plastic look, no studio glamour lighting. Must look like a real photograph taken by a real person, indistinguishable from reality.";

const VARIATIONS = [
  "Person A: unique face, casual t-shirt and jeans, relaxed standing pose, looking at the camera.",
  "Person B: a different face and ethnicity, smart casual shirt, sitting pose, natural smile, slight head tilt.",
  "Person C: a different face and age, jacket or hoodie, walking candid mid-step, looking away from camera.",
  "Person D: a different face, traditional or formal outfit, leaning against a wall or object, arms crossed.",
  "Person E: a different face and hairstyle, sporty or streetwear outfit, close-up half-body selfie-style angle.",
  "Person F: a different face, colorful patterned clothes, candid laughing moment, three-quarter angle.",
];

function b64(res: { data?: Array<{ b64_json?: string; url?: string }> | null }) {
  const img = res.data?.[0];
  if (img?.b64_json) return `data:image/jpeg;base64,${img.b64_json}`;
  if (img?.url) return img.url;
  throw new Error("Gambar tidak dihasilkan");
}

function friendly(e: unknown) {
  console.error(e);
  const s = (e as { httpStatus?: number })?.httpStatus;
  if (s === 402) return "Kredit AI habis. Silakan isi ulang kredit workspace.";
  if (s === 429) return "Terlalu banyak permintaan, coba lagi sebentar.";
  return "Gagal membuat gambar. Coba ubah deskripsi lalu ulangi.";
}

export const textToImage = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        prompt: z.string().min(3).max(500),
        shape: z.enum(["potret", "persegi", "lanskap"]),
        variant: z.number().int().min(0).max(5),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { generateImage } = await import("@lovable.dev/ai-gateway");
    try {
      const res = await generateImage({
        model: "openai/gpt-image-2.5-sunburst",
        prompt: `${data.prompt}\n\nIf the scene contains people: ${VARIATIONS[data.variant] ?? ""} Each photo in the set has a different person, outfit, style and pose.\n\n${REALISM}`,
        size: SIZES[data.shape],
        quality: "high",
        output_format: "jpeg",
      });
      return { image: b64(res), error: null as string | null };
    } catch (e) {
      return { image: null, error: friendly(e) };
    }
  });

export const imageToImage = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        prompt: z.string().min(3).max(500),
        shape: z.enum(["potret", "persegi", "lanskap"]),
        images: z.array(z.string().startsWith("data:image/")).min(1).max(3),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const { editImage } = await import("@lovable.dev/ai-gateway");
    try {
      const blobs = await Promise.all(data.images.map((u) => fetch(u).then((r) => r.blob())));
      const res = await editImage({
        model: "openai/gpt-image-2.5-sunburst",
        image: blobs,
        prompt: `Edit instruction: ${data.prompt}\n\nThe first image is the person reference. Keep the person's identity EXACTLY identical: same face, facial features, face shape, eyes, nose, lips, skin tone, hairline, body shape, posture, height proportions and build. Do not beautify or alter the face. Change only what the instruction asks (clothing, background, atmosphere). Additional images, if any, are references for outfit or scene to copy accurately.\n\n${REALISM}`,
        size: SIZES[data.shape],
        quality: "high",
        output_format: "jpeg",
      });
      return { image: b64(res), error: null as string | null };
    } catch (e) {
      return { image: null, error: friendly(e) };
    }
  });
