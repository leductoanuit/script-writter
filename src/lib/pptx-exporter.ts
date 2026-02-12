import PptxGenJS from "pptxgenjs";
import { Slide } from "@/types/slide";

/** Generate and download a PPTX file from slides (client-side) */
export async function exportSlidesToPptx(slides: Slide[]): Promise<void> {
  if (slides.length === 0) return;

  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_WIDE"; // 16:9

  for (const slide of slides) {
    const pptxSlide = pres.addSlide();

    // Centered text on white background
    pptxSlide.addText(slide.text, {
      x: "10%",
      y: "10%",
      w: "80%",
      h: "80%",
      fontSize: 24,
      color: "333333",
      fontFace: "Arial",
      align: "center",
      valign: "middle",
      wrap: true,
    });

    // Notes with slide number and duration for reference in Canva
    pptxSlide.addNotes(`Slide ${slide.slideNumber} | Duration: ${slide.duration}s`);
  }

  const ts = new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-");
  await pres.writeFile({ fileName: `slides-${ts}.pptx` });
}
