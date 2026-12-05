import { ScreenBar } from "@/components/shell/screen-bar";

/** Écrans de l'application autres que la Vue d'ensemble : ligne haute commune. */
export default function ScreensLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ScreenBar />
      {children}
    </>
  );
}
