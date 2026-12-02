import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState, type ReactNode } from "react";
import {
  Crown,
  ChevronRight,
  ImageIcon,
  Images,
  FilePenLine,
  Palette,
  Check,
  WandSparkles,
  Zap,
  ShieldCheck,
  Lock,
  Download,
  Upload,
  X,
  Loader2,
  RectangleHorizontal,
  Square,
} from "lucide-react";
import hero from "@/assets/hero-art.png.asset.json";
import { textToImage, imageToImage } from "@/lib/images.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "ARVIN PRO — Ubah ide jadi foto yang terlihat nyata" },
      {
        name: "description",
        content:
          "Teks ke Gambar dan Gambar ke Gambar ultra realistis, simpan langsung ke galeri HP.",
      },
      { property: "og:title", content: "ARVIN PRO" },
      { property: "og:description", content: "Buat foto ultra realistis dari teks atau gambar." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

type Mode = "t2i" | "i2i";
type Shape = "potret" | "persegi" | "lanskap";
type Slot = { status: "loading" | "done" | "error"; src?: string; error?: string };

const T2I_COUNT = 6;
const I2I_COUNT = 2;

async function saveImage(src: string, name: string) {
  const blob = await (await fetch(src)).blob();
  const file = new File([blob], name, { type: blob.type || "image/jpeg" });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: name });
      return;
    } catch (e) {
      if ((e as DOMException).name === "AbortError") return;
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function readFile(f: File) {
  return new Promise<string>((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const max = 1536,
        k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL("image/jpeg", 0.92));
      URL.revokeObjectURL(img.src);
    };
    img.onerror = rej;
    img.src = URL.createObjectURL(f);
  });
}

function Index() {
  const [mode, setMode] = useState<Mode>("t2i");
  const [prompt, setPrompt] = useState("");
  const [shape, setShape] = useState<Shape>("potret");
  const [refs, setRefs] = useState<string[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const t2i = useServerFn(textToImage);
  const i2i = useServerFn(imageToImage);
  const busy = slots.some((s) => s.status === "loading");
  const count = mode === "t2i" ? T2I_COUNT : I2I_COUNT;
  const canGo = prompt.trim().length >= 3 && !busy && (mode === "t2i" || refs.length > 0);

  const run = () => {
    setSlots(Array.from({ length: count }, () => ({ status: "loading" })));
    for (let i = 0; i < count; i++) {
      const p =
        mode === "t2i"
          ? t2i({ data: { prompt: prompt.trim(), shape, variant: i } })
          : i2i({ data: { prompt: prompt.trim(), shape, images: refs } });
      p.then((r) =>
        r.image
          ? ({ status: "done", src: r.image } as Slot)
          : ({ status: "error", error: r.error ?? "Gagal" } as Slot),
      )
        .catch(() => ({ status: "error", error: "Koneksi terputus, coba lagi." }) as Slot)
        .then((s) => setSlots((prev) => prev.map((x, j) => (j === i ? s : x))));
    }
  };

  const onFiles = async (files: FileList | null) => {
    if (!files) return;
    const list = await Promise.all(
      Array.from(files)
        .slice(0, 3 - refs.length)
        .map(readFile),
    );
    setRefs((r) => [...r, ...list].slice(0, 3));
  };

  return (
    <div className="min-h-screen bg-page bg-background text-foreground">
      <main className="mx-auto max-w-xl px-4 pb-10 pt-5">
        <header className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <img src="/favicon.svg" alt="" className="size-12" />
            <div>
              <h1 className="text-2xl font-extrabold leading-none tracking-tight">
                ARVIN <span className="text-primary">PRO</span>
              </h1>
              <p className="text-xs font-semibold text-muted-foreground">Create • Edit • Share</p>
            </div>
          </div>
          <button className="flex shrink-0 items-center gap-1.5 rounded-full border border-primary/40 bg-foreground px-3 py-1.5 text-xs font-bold text-gold shadow-glow">
            <Crown className="size-4" /> Premium{" "}
            <ChevronRight className="size-3.5 text-primary-foreground" />
          </button>
        </header>

        <section className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center gap-2 pt-4">
          <div className="min-w-0">
            <h2 className="text-[1.75rem] font-extrabold leading-[1.05] tracking-tight sm:text-4xl">
              Ubah ide jadi <span className="bg-brand bg-clip-text text-transparent">foto</span>{" "}
              yang terlihat nyata
            </h2>
            <p className="mt-3 text-sm font-medium text-muted-foreground">
              Buat foto dari teks atau gambar, lalu simpan ke galeri HP.
            </p>
          </div>
          <img
            src={hero.url}
            alt="Ilustrasi foto ARVIN PRO"
            fetchPriority="high"
            className="aspect-square w-full object-contain mix-blend-multiply"
          />
        </section>

        <div className="mt-5 grid grid-cols-2 gap-1 rounded-full border border-border bg-card p-1 shadow-soft backdrop-blur">
          {(
            [
              ["t2i", "Teks ke Gambar", ImageIcon],
              ["i2i", "Gambar ke Gambar", Images],
            ] as const
          ).map(([m, label, Icon]) => (
            <button
              key={m}
              onClick={() => {
                setMode(m);
                setSlots([]);
              }}
              className={`flex items-center justify-center gap-2 rounded-full px-3 py-3 text-sm font-bold transition ${mode === m ? "bg-brand text-primary-foreground shadow-glow" : "text-foreground"}`}
            >
              <Icon className="size-5" /> {label}
            </button>
          ))}
        </div>

        {mode === "i2i" && (
          <Card icon={<Upload className="size-6" />} title="Foto Referensi">
            <p className="mb-3 text-xs text-muted-foreground">
              Foto pertama = wajah & tubuh yang dipertahankan. Tambahan (opsional) = contoh
              pakaian/suasana.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {refs.map((r, i) => (
                <div
                  key={i}
                  className="relative aspect-square overflow-hidden rounded-xl border border-border"
                >
                  <img src={r} alt={`Referensi ${i + 1}`} className="size-full object-cover" />
                  {i === 0 && (
                    <span className="absolute bottom-1 left-1 rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-primary-foreground">
                      Wajah
                    </span>
                  )}
                  <button
                    aria-label="Hapus"
                    onClick={() => setRefs(refs.filter((_, j) => j !== i))}
                    className="absolute right-1 top-1 rounded-full bg-foreground/70 p-1 text-primary-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              {refs.length < 3 && (
                <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/40 bg-secondary text-xs font-bold text-primary">
                  <Upload className="size-5" /> Unggah
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void onFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              )}
            </div>
          </Card>
        )}

        <Card
          icon={<FilePenLine className="size-6" />}
          title={mode === "t2i" ? "Deskripsi Gambar" : "Perintah Perubahan"}
        >
          <div className="rounded-2xl border border-border bg-background/60 p-3">
            <textarea
              value={prompt}
              maxLength={500}
              rows={3}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === "t2i"
                  ? "Contoh: seorang nelayan tua tersenyum di perahu kayu saat matahari terbit..."
                  : "Contoh: ganti pakaian jadi kemeja batik, suasana di kafe sore hari..."
              }
              className="w-full resize-none bg-transparent text-sm outline-hidden placeholder:italic placeholder:text-muted-foreground"
            />
            <p className="text-right text-xs font-semibold text-primary">{prompt.length}/500</p>
          </div>
        </Card>

        <div className="mt-5 flex items-center gap-2 px-1 text-lg font-bold">
          <Palette className="size-6 text-primary" /> Bentuk Gambar
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(
            [
              ["potret", "Potret", ImageIcon],
              ["persegi", "Persegi", Square],
              ["lanskap", "Lanskap", RectangleHorizontal],
            ] as const
          ).map(([s, label, Icon]) => (
            <button
              key={s}
              onClick={() => setShape(s)}
              className={`relative flex flex-col items-center gap-1 rounded-2xl border-2 py-3 text-sm font-bold transition ${shape === s ? "border-accent/60 bg-brand text-primary-foreground shadow-glow" : "border-border bg-card"}`}
            >
              {shape === s && (
                <span className="absolute -right-1.5 -top-1.5 rounded-full bg-primary p-1 ring-2 ring-background">
                  <Check className="size-3" />
                </span>
              )}
              <Icon className="size-6" /> {label}
            </button>
          ))}
        </div>

        <button
          disabled={!canGo}
          onClick={run}
          className="mt-5 flex w-full items-center justify-between rounded-full bg-brand px-6 py-4 text-xl font-extrabold text-primary-foreground shadow-glow ring-4 ring-accent/20 transition disabled:opacity-50"
        >
          {busy ? <Loader2 className="size-7 animate-spin" /> : <WandSparkles className="size-7" />}
          <span>{busy ? "Sedang membuat..." : `Buat ${count} Gambar`}</span>
          <ChevronRight className="size-6" />
        </button>
        {mode === "i2i" && refs.length === 0 && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Unggah foto referensi terlebih dahulu.
          </p>
        )}

        {slots.length > 0 && (
          <section className="mt-6">
            <h3 className="mb-2 px-1 text-lg font-bold">Hasil — pilih favoritmu</h3>
            <div className="grid grid-cols-2 gap-3">
              {slots.map((s, i) => (
                <div
                  key={i}
                  className={`relative overflow-hidden rounded-2xl border border-border bg-card shadow-soft ${shape === "potret" ? "aspect-[2/3]" : shape === "lanskap" ? "aspect-[3/2]" : "aspect-square"}`}
                >
                  {s.status === "loading" && (
                    <div className="flex size-full animate-pulse flex-col items-center justify-center gap-2 bg-secondary text-xs font-semibold text-muted-foreground">
                      <Loader2 className="size-6 animate-spin text-primary" />
                      Foto {i + 1}
                    </div>
                  )}
                  {s.status === "error" && (
                    <div className="flex size-full items-center justify-center p-3 text-center text-xs text-destructive">
                      {s.error}
                    </div>
                  )}
                  {s.status === "done" && s.src && (
                    <>
                      <img src={s.src} alt={`Hasil ${i + 1}`} className="size-full object-cover" />
                      <button
                        onClick={() =>
                          void saveImage(s.src!, `arvin-pro-${Date.now()}-${i + 1}.jpg`)
                        }
                        className="absolute bottom-2 right-2 flex items-center gap-1 rounded-full bg-brand px-3 py-1.5 text-xs font-bold text-primary-foreground shadow-glow"
                      >
                        <Download className="size-4" /> Simpan
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        <footer className="mt-8 grid grid-cols-3 gap-2 text-center text-[11px] font-semibold">
          <span className="flex items-center justify-center gap-1">
            <Zap className="size-4 text-primary" />
            Proses Cepat
          </span>
          <span className="flex items-center justify-center gap-1">
            <ShieldCheck className="size-4 text-primary" />
            Hasil Berkualitas
          </span>
          <span className="flex items-center justify-center gap-1">
            <Lock className="size-4 text-primary" />
            Aman & Terpercaya
          </span>
        </footer>
      </main>
    </div>
  );
}

function Card({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-3xl border border-border bg-card p-4 shadow-soft backdrop-blur">
      <div className="flex size-14 items-center justify-center rounded-full bg-brand text-primary-foreground shadow-glow">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="mb-2 text-lg font-bold">{title}</h3>
        {children}
      </div>
    </div>
  );
}
